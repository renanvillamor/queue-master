const { spawnSync } = require("node:child_process");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..");
const androidDir = path.join(projectRoot, "android");
const isWindows = process.platform === "win32";
const gradleCommand = isWindows ? "gradlew.bat" : "./gradlew";
const gradleArgs = ["assembleRelease", "--console=plain"];

const result = spawnSync(gradleCommand, gradleArgs, {
  cwd: androidDir,
  stdio: "inherit",
  shell: isWindows,
  env: {
    ...process.env,
    NODE_ENV: "production",
  },
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);
