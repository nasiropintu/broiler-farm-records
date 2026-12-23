import { readFileSync, writeFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync("package.json", "utf8"));
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error("Expected a three-part version.");
const [major, minor, patch] = version.split(".").map(Number);
if (minor > 99 || patch > 99) throw new Error("Minor and patch versions must be below 100.");
const versionCode = major * 10000 + minor * 100 + patch;
const file = "android/app/build.gradle";
const gradle = readFileSync(file, "utf8");
if (!/versionCode\s+\d+/.test(gradle) || !/versionName\s+"[^"]+"/.test(gradle)) {
  throw new Error("Android version fields were not found.");
}
writeFileSync(file, gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
  .replace(/versionName\s+"[^"]+"/, `versionName "${version}"`));
