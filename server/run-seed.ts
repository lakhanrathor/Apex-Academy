import { seedDatabase } from "./seed-data";

async function main() {
  try {
    const results = await seedDatabase();
    console.log("Seeding results:", results);
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exit(1);
  }
}

main();
