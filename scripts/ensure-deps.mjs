import { existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const vitePkg = join(root, "node_modules", "vite", "package.json");

if (!existsSync(vitePkg)) {
  console.log("[lab-server] 未检测到依赖，正在执行 npm install …\n");
  try {
    execSync("npm install", { cwd: root, stdio: "inherit" });
  } catch {
    console.error("\n[lab-server] 依赖安装失败。请在项目目录手动执行：");
    console.error('  cd "/Users/huangrong/AI Lab/客户端"');
    console.error("  npm install\n");
    process.exit(1);
  }
}
