// Shared by the test scripts. Uses only the publishable key.
export const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const accounts = {
  admin: { email: "admin@example.com", password: process.env.TEST_ADMIN_PASSWORD },
  office: { email: "office@example.com", password: process.env.TEST_OFFICE_PASSWORD },
  technician: { email: "technician@example.com", password: process.env.TEST_TECHNICIAN_PASSWORD },
};

// Only the visit and screen tests need the second technician.
export function secondTechnician() {
  const password = process.env.TEST_TECHNICIAN2_PASSWORD;
  if (!password) {
    console.error("Add TEST_TECHNICIAN2_PASSWORD to .env.test.local.");
    process.exit(1);
  }
  return { email: "technician2@example.com", password };
}

const missing = Object.entries(accounts).filter(([, a]) => !a.password).map(([r]) => r);
if (!url || !key || missing.length) {
  console.error("Missing settings. Check .env.local and .env.test.local.", missing.join(", "));
  process.exit(1);
}

let failures = 0;
export function check(name, passed, detail = "") {
  if (!passed) failures++;
  console.log(`${passed ? "PASS" : "FAIL"}  ${name}${passed || !detail ? "" : `  -> ${detail}`}`);
}
export function finish() {
  console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll checks passed");
  process.exit(failures ? 1 : 0);
}
