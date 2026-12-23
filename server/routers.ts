import { z } from "zod";
import { and, desc, eq, ne } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { RECORD_TYPES, REGISTER_DEFINITIONS, validateExpenseData, type FarmRecordData, type RecordType } from "../shared/farmRecords";
import { getDb } from "./db";
import { farmRecords } from "../drizzle/schema";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";

const recordTypeSchema = z.enum(RECORD_TYPES);
const listInput = z.object({ recordType: recordTypeSchema.optional() }).optional();
const saveInput = z.object({
  id: z.number().int().positive().optional(),
  recordType: recordTypeSchema,
  data: z.record(z.string(), z.unknown()),
});

function normalizeRecordData(recordType: RecordType, raw: Record<string, unknown>): FarmRecordData {
  if (recordType === "expense") raw = { ...raw, expenseScope: raw.expenseScope || "Batch" };
  const definition = REGISTER_DEFINITIONS[recordType];
  const normalized: FarmRecordData = {};
  for (const field of definition.fields) {
    if (field.computed) continue;
    const rawValue = raw[field.key];
    if (rawValue === undefined || rawValue === null || rawValue === "") {
      if (field.required) throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} is required.` });
      continue;
    }
    if (field.kind === "number") {
      const value = Number(rawValue);
      if (!Number.isFinite(value) || value < 0) {
        throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} must be a non-negative number.` });
      }
      normalized[field.key] = value;
      continue;
    }
    if (field.kind === "date") {
      if (typeof rawValue !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(rawValue)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} must be a valid date.` });
      }
      normalized[field.key] = rawValue;
      continue;
    }
    if (typeof rawValue !== "string") {
      throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} must be text.` });
    }
    const value = rawValue.trim();
    if (!value && field.required) throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} is required.` });
    if (field.kind === "select" && field.options && !field.options.includes(value)) {
      throw new TRPCError({ code: "BAD_REQUEST", message: `Choose a valid ${field.label.toLowerCase()}.` });
    }
    if (value) normalized[field.key] = value;
  }
  return normalized;
}

function getDbOrThrow(db: Awaited<ReturnType<typeof getDb>>) {
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "The farm-record database is not available right now." });
  return db;
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  farmRecords: router({
    list: protectedProcedure.input(listInput).query(async ({ ctx, input }) => {
      const db = getDbOrThrow(await getDb());
      const conditions = input?.recordType
        ? and(eq(farmRecords.ownerId, ctx.user.id), eq(farmRecords.recordType, input.recordType))
        : eq(farmRecords.ownerId, ctx.user.id);
      const rows = await db.select().from(farmRecords).where(conditions).orderBy(desc(farmRecords.createdAt)).limit(5000);
      return rows.map(row => ({ ...row, data: (row.data ?? {}) as FarmRecordData }));
    }),
    save: protectedProcedure.input(saveInput).mutation(async ({ ctx, input }) => {
      const db = getDbOrThrow(await getDb());
      const data = normalizeRecordData(input.recordType, input.data);
      if (input.recordType === "expense") {
        const error = validateExpenseData(data);
        if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error });
      }
      const batchId = typeof data.batchId === "string" ? data.batchId : null;
      const dateValue = data[REGISTER_DEFINITIONS[input.recordType].dateKey];
      const recordDate = typeof dateValue === "string" ? dateValue : null;

      if (input.recordType === "batch") {
        if (!batchId) throw new TRPCError({ code: "BAD_REQUEST", message: "Batch ID is required." });
        const duplicate = await db.select({ id: farmRecords.id }).from(farmRecords).where(and(
          eq(farmRecords.ownerId, ctx.user.id),
          eq(farmRecords.recordType, "batch"),
          eq(farmRecords.batchId, batchId),
        )).limit(1);
        if (duplicate.length && duplicate[0].id !== input.id) {
          throw new TRPCError({ code: "CONFLICT", message: "That Batch ID is already in use." });
        }
      } else if (batchId) {
        const batch = await db.select({ id: farmRecords.id }).from(farmRecords).where(and(
          eq(farmRecords.ownerId, ctx.user.id),
          eq(farmRecords.recordType, "batch"),
          eq(farmRecords.batchId, batchId),
        )).limit(1);
        if (!batch.length) throw new TRPCError({ code: "BAD_REQUEST", message: "Choose a Batch ID from your batch register first." });
      }

      if (input.id !== undefined) {
        const existing = await db.select().from(farmRecords).where(and(
          eq(farmRecords.id, input.id),
          eq(farmRecords.ownerId, ctx.user.id),
        )).limit(1);
        if (!existing.length) throw new TRPCError({ code: "NOT_FOUND", message: "Record not found." });
        const old = existing[0];
        if (old.recordType !== input.recordType) throw new TRPCError({ code: "BAD_REQUEST", message: "A record type cannot be changed." });
        if (input.recordType === "batch" && old.batchId !== batchId && old.batchId) {
          const linked = await db.select({ id: farmRecords.id }).from(farmRecords).where(and(
            eq(farmRecords.ownerId, ctx.user.id),
            eq(farmRecords.batchId, old.batchId),
            ne(farmRecords.recordType, "batch"),
          )).limit(1);
          if (linked.length) throw new TRPCError({ code: "BAD_REQUEST", message: "This Batch ID already links records and cannot be changed." });
        }
        await db.update(farmRecords).set({ batchId, recordDate, data, updatedAt: new Date() }).where(and(
          eq(farmRecords.id, input.id),
          eq(farmRecords.ownerId, ctx.user.id),
        ));
        return { id: input.id, success: true };
      }

      try {
        await db.insert(farmRecords).values({
          ownerId: ctx.user.id,
          recordType: input.recordType,
          batchId,
          recordDate,
          data,
        });
      } catch (error) {
        if ((error as { code?: string } | null)?.code === "ER_DUP_ENTRY" && input.recordType === "batch") {
          throw new TRPCError({ code: "CONFLICT", message: "That Batch ID is already in use." });
        }
        throw error;
      }
      return { success: true };
    }),
    remove: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = getDbOrThrow(await getDb());
      const existing = await db.select().from(farmRecords).where(and(
        eq(farmRecords.id, input.id),
        eq(farmRecords.ownerId, ctx.user.id),
      )).limit(1);
      if (!existing.length) throw new TRPCError({ code: "NOT_FOUND", message: "Record not found." });
      if (existing[0].recordType === "batch" && existing[0].batchId) {
        const linked = await db.select({ id: farmRecords.id }).from(farmRecords).where(and(
          eq(farmRecords.ownerId, ctx.user.id),
          eq(farmRecords.batchId, existing[0].batchId),
          ne(farmRecords.recordType, "batch"),
        )).limit(1);
        if (linked.length) throw new TRPCError({ code: "BAD_REQUEST", message: "This batch has linked records. Remove those records before deleting the batch." });
      }
      await db.delete(farmRecords).where(and(eq(farmRecords.id, input.id), eq(farmRecords.ownerId, ctx.user.id)));
      return { success: true } as const;
    }),
  }),
});

export type AppRouter = typeof appRouter;
