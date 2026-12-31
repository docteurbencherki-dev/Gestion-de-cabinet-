import { execSync } from "child_process";

try {
  console.log("Restoring via git checkout...");
  execSync("git checkout .", { stdio: "inherit" });
  console.log("Restored successfully!");
} catch (error) {
  console.error("Error restoring file:", error);
}
