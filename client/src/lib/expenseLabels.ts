import type { Lang } from "@/lib/i18n";

const labels = {
  en: {
    eyebrow: "FINANCIAL RECORDS", title: "Expense tracking",
    subtitle: "Manage farm overhead, batch costs and unpaid balances.",
    overview: "Overview", fixed: "Fixed expenses", batch: "Batch expenses", setup: "Category setup",
    total: "Total expenses", paid: "Paid so far", outstanding: "Outstanding",
    fixedTotal: "Fixed costs", batchTotal: "Batch costs", breakdown: "Spending by category",
    allTime: "All time", month: "Month", noCosts: "No matching expenses.",
    export: "Export CSV", allocation: "Fixed costs are tracked farm-wide and are not automatically allocated to individual batches.",
    addFixed: "Add fixed expense", addBatch: "Add batch expense", addCategory: "Add category",
    categories: "Expense categories", setupHelp: "Use the built-in categories or add your own. Categories remain on existing records if removed here.",
    fixedHelp: "Farm-wide overhead such as rent, salaries and insurance. Fixed entries can be recorded before creating a batch.",
    batchHelp: "Costs assigned to a specific batch. Create a batch first to record these expenses.",
    builtIn: "Built-in", custom: "Custom", recent: "Recent expenses",
    scope: "Type", category: "Category", amount: "Amount", date: "Date", batchLabel: "Batch",
  },
  bn: {
    eyebrow: "আর্থিক রেকর্ড", title: "খরচের হিসাব",
    subtitle: "খামারের স্থায়ী খরচ, ব্যাচের খরচ এবং বকেয়া পরিচালনা করুন।",
    overview: "সারসংক্ষেপ", fixed: "স্থায়ী খরচ", batch: "ব্যাচের খরচ", setup: "খাত সেটআপ",
    total: "মোট খরচ", paid: "পরিশোধিত", outstanding: "বকেয়া",
    fixedTotal: "স্থায়ী খরচ", batchTotal: "ব্যাচ খরচ", breakdown: "খাত অনুযায়ী খরচ",
    allTime: "সব সময়", month: "মাস", noCosts: "কোনো মিল পাওয়া খরচ নেই।",
    export: "CSV ডাউনলোড", allocation: "স্থায়ী খরচ পুরো খামারের জন্য লেখা হয়। পৃথক ব্যাচে স্বয়ংক্রিয়ভাবে ভাগ হয় না।",
    addFixed: "স্থায়ী খরচ যোগ", addBatch: "ব্যাচ খরচ যোগ", addCategory: "খাত যোগ",
    categories: "খরচের খাত", setupHelp: "নির্ধারিত খাত ব্যবহার করুন অথবা নিজের খাত যোগ করুন। খাত মুছলেও পুরোনো রেকর্ড থাকবে।",
    fixedHelp: "ভাড়া, বেতন ও বীমার মতো খামারজুড়ে খরচ। ব্যাচ তৈরির আগেও লেখা যায়।",
    batchHelp: "নির্দিষ্ট ব্যাচের খরচ। লিখতে আগে ব্যাচ তৈরি করুন।",
    builtIn: "নির্ধারিত", custom: "নিজস্ব", recent: "সাম্প্রতিক খরচ",
    scope: "ধরন", category: "খাত", amount: "পরিমাণ", date: "তারিখ", batchLabel: "ব্যাচ",
  },
};

export const expenseLabels = (lang: Lang) => labels[lang];
