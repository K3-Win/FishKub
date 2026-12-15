const fs = require("fs");
const path = require("path");

const BANNED_OPCODES = {
  0x5f: "PUSH0",
  0x5c: "TLOAD",
  0x5d: "TSTORE",
  0x5e: "MCOPY",
  0x49: "BLOBHASH",
  0x4a: "BLOBBASEFEE",
};

function scanBytecode(hex) {
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  const bytes = Buffer.from(clean, "hex");
  const hits = [];

  for (let i = 0; i < bytes.length; i++) {
    const op = bytes[i];
    if (BANNED_OPCODES[op]) {
      hits.push({ offset: i, opcode: BANNED_OPCODES[op], hex: `0x${op.toString(16)}` });
    }
    // Skip PUSH1..PUSH32 immediate data
    if (op >= 0x60 && op <= 0x7f) {
      i += op - 0x5f;
    }
  }
  return { byteLength: bytes.length, hits };
}

const artifactPath = path.join(
  __dirname,
  "..",
  "artifacts",
  "contracts",
  "FishKubXArcade.sol",
  "FishKubXArcade.json"
);

if (!fs.existsSync(artifactPath)) {
  console.error("Artifact not found. Run `npm run compile` first.");
  process.exit(1);
}

const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
const deployScan = scanBytecode(artifact.bytecode);
const runtimeScan = scanBytecode(artifact.deployedBytecode);

console.log(`FishKubXArcade initcode bytes: ${deployScan.byteLength}`);
console.log(`FishKubXArcade runtime bytes:  ${runtimeScan.byteLength} / 24576`);

if (runtimeScan.byteLength > 24576) {
  console.error("FAIL: Runtime bytecode exceeds 24,576 byte EIP-170 limit!");
  process.exit(1);
}

if (deployScan.hits.length > 0 || runtimeScan.hits.length > 0) {
  console.error("FAIL: Found KUB Mainnet incompatible opcodes:", {
    initcode: deployScan.hits,
    runtime: runtimeScan.hits,
  });
  process.exit(1);
}

console.log("PASS: Zero banned opcodes (PUSH0/MCOPY/TLOAD/TSTORE/BLOB*) — KUB Mainnet (96) ready!");
