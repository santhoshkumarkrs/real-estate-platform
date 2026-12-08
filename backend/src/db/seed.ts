import "dotenv/config";
import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";
import { AMENITIES } from "../constants.js";

/**
 * Usage:
 *   npm run seed                 -> tops up to 50,000 properties
 *   npm run seed -- 100000       -> tops up to 100,000
 *   npm run seed -- 50000 --reset  -> wipes properties/inquiries first
 */
const args = process.argv.slice(2);
const TARGET = Number(args.find((a) => /^\d+$/.test(a))) || 50_000;
const RESET = args.includes("--reset");
const BATCH = 2_000;

const DEMO_PASSWORD = "Password@123";

// city -> [price-per-sqft (INR, sale) multiplier, localities]
const CITIES: Record<string, { factor: number; localities: string[] }> = {
  Mumbai: { factor: 2.4, localities: ["Andheri West", "Bandra", "Powai", "Thane", "Navi Mumbai", "Borivali", "Chembur", "Worli"] },
  Delhi: { factor: 1.7, localities: ["Dwarka", "Saket", "Rohini", "Vasant Kunj", "Lajpat Nagar", "Janakpuri"] },
  Gurugram: { factor: 1.6, localities: ["Sector 56", "DLF Phase 3", "Golf Course Road", "Sohna Road", "Sector 82"] },
  Noida: { factor: 1.1, localities: ["Sector 62", "Sector 137", "Greater Noida West", "Sector 75", "Sector 150"] },
  Bengaluru: { factor: 1.5, localities: ["Whitefield", "Koramangala", "HSR Layout", "Indiranagar", "Electronic City", "Hebbal", "Sarjapur Road"] },
  Hyderabad: { factor: 1.2, localities: ["Gachibowli", "Madhapur", "Kondapur", "Kukatpally", "Banjara Hills", "Miyapur"] },
  Chennai: { factor: 1.1, localities: ["Adyar", "OMR", "Velachery", "Anna Nagar", "Porur", "T. Nagar", "Tambaram", "Perungudi"] },
  Pune: { factor: 1.1, localities: ["Hinjewadi", "Baner", "Wakad", "Kharadi", "Hadapsar", "Kothrud"] },
  Kolkata: { factor: 0.9, localities: ["Salt Lake", "New Town", "Behala", "Garia", "Howrah"] },
  Ahmedabad: { factor: 0.8, localities: ["Satellite", "Bopal", "Prahlad Nagar", "Gota", "Maninagar"] },
  Coimbatore: { factor: 0.65, localities: ["RS Puram", "Saravanampatti", "Peelamedu", "Gandhipuram"] },
  Kochi: { factor: 0.8, localities: ["Kakkanad", "Edappally", "Marine Drive", "Vyttila"] },
};

const TYPE_LABEL = { apartment: "Apartment", house: "Independent House", villa: "Villa", plot: "Plot", commercial: "Commercial Space" } as const;
type Type = keyof typeof TYPE_LABEL;
const TYPES: Type[] = ["apartment", "apartment", "apartment", "apartment", "house", "villa", "plot", "commercial"];
const ADJECTIVES = ["Spacious", "Luxurious", "Well-ventilated", "Newly built", "Modern", "Elegant", "Premium", "Cozy", "Bright", "Ready-to-move"];
const FURNISHING = ["unfurnished", "semi-furnished", "furnished"];

const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T,>(arr: readonly T[]): T => arr[rand(0, arr.length - 1)];
const roundTo = (n: number, step: number) => Math.max(step, Math.round(n / step) * step);

function makeProperty(ownerId: number) {
  const city = pick(Object.keys(CITIES));
  const { factor, localities } = CITIES[city];
  const locality = pick(localities);
  const type = pick(TYPES);
  const listing = Math.random() < 0.72 ? "sale" : "rent";

  const bedrooms = type === "plot" ? 0 : type === "commercial" ? rand(0, 2) : type === "apartment" ? rand(1, 4) : rand(2, 6);
  const bathrooms = type === "plot" ? 0 : Math.max(1, Math.min(bedrooms, rand(1, bedrooms || 1)));
  const area =
    type === "plot" ? rand(600, 4800) : type === "commercial" ? rand(300, 5000) : roundTo(bedrooms * rand(380, 620) + rand(100, 300), 10);

  const perSqft = 4500 * factor * (0.8 + Math.random() * 0.6) * (type === "villa" ? 1.5 : type === "plot" ? 0.7 : 1);
  const salePrice = roundTo(area * perSqft, 50_000);
  // rent is a monthly figure, roughly 0.25% of value
  const price = listing === "sale" ? salePrice : roundTo(salePrice * 0.0025 + (type === "commercial" ? 20_000 : 0), 500);

  const bhk = bedrooms > 0 && type !== "commercial" ? `${bedrooms} BHK ` : "";
  const title = `${pick(ADJECTIVES)} ${bhk}${TYPE_LABEL[type]} for ${listing === "sale" ? "Sale" : "Rent"} in ${locality}`;

  const amenities = AMENITIES.filter(() => Math.random() < 0.42);
  const description =
    `${title}, ${city}.\n\n` +
    `This ${area} sq.ft. ${TYPE_LABEL[type].toLowerCase()} is located in the heart of ${locality}, close to schools, hospitals, ` +
    `shopping and public transport. ${bedrooms > 0 ? `It offers ${bedrooms} bedroom${bedrooms > 1 ? "s" : ""} and ${bathrooms} bathroom${bathrooms > 1 ? "s" : ""}, with plenty of natural light and ventilation. ` : ""}` +
    `The property has clear title and all documents are ready for verification. Contact the owner directly - no brokerage.`;

  return {
    owner_id: ownerId,
    title,
    description,
    city,
    locality,
    price,
    listing_type: listing,
    property_type: type,
    bedrooms,
    bathrooms,
    area_sqft: area,
    furnishing: type === "plot" ? "unfurnished" : pick(FURNISHING),
    amenities,
    // spread listings over the last ~6 months
    created_at: new Date(Date.now() - rand(0, 180 * 24 * 3600) * 1000 - rand(0, 999)).toISOString(),
  };
}

async function main() {
  const t0 = Date.now();
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  if (RESET) {
    await pool.query("TRUNCATE inquiries, properties RESTART IDENTITY CASCADE");
    console.log("Existing properties and inquiries removed");
  }

  // demo owners: demo@example.com is the one to log in with
  const owners: number[] = [];
  const demoUsers = [
    ["Demo User", "demo@example.com", "9876543210", "owner"],
    ["Aarav Realty", "aarav@example.com", "9876500001", "agent"],
    ["Meera Nair", "meera@example.com", "9876500002", "owner"],
    ["Karthik Rao", "karthik@example.com", "9876500003", "owner"],
    ["Sneha Kapoor", "sneha@example.com", "9876500004", "agent"],
    ["Rahul Verma", "rahul@example.com", "9876500005", "buyer"],
  ];
  for (const [name, email, phone, role] of demoUsers) {
    const { rows } = await pool.query<{ id: number }>(
      `INSERT INTO users (name, email, phone, role, password_hash)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [name, email, phone, role, hash]
    );
    if (role !== "buyer") owners.push(rows[0].id);
  }

  const { rows: countRows } = await pool.query<{ count: number }>("SELECT COUNT(*)::int AS count FROM properties");
  const missing = TARGET - countRows[0].count;
  if (missing <= 0) {
    console.log(`Already have ${countRows[0].count} properties (target ${TARGET}). Nothing to insert.`);
    await pool.end();
    return;
  }

  console.log(`Inserting ${missing} properties...`);
  let inserted = 0;
  while (inserted < missing) {
    const size = Math.min(BATCH, missing - inserted);
    const batch = Array.from({ length: size }, () => makeProperty(pick(owners)));
    await pool.query(
      `INSERT INTO properties
         (owner_id, title, description, city, locality, price, listing_type, property_type,
          bedrooms, bathrooms, area_sqft, furnishing, amenities, created_at)
       SELECT x.owner_id, x.title, x.description, x.city, x.locality, x.price, x.listing_type, x.property_type,
              x.bedrooms, x.bathrooms, x.area_sqft, x.furnishing,
              ARRAY(SELECT jsonb_array_elements_text(x.amenities)), x.created_at
         FROM jsonb_to_recordset($1::jsonb) AS x(
           owner_id int, title text, description text, city text, locality text, price numeric,
           listing_type text, property_type text, bedrooms int, bathrooms int, area_sqft int,
           furnishing text, amenities jsonb, created_at timestamptz)`,
      [JSON.stringify(batch)]
    );
    inserted += size;
    process.stdout.write(`\r  ${inserted}/${missing}`);
  }

  await pool.query("ANALYZE properties");
  console.log(`\nDone in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  console.log(`Login with  demo@example.com / ${DEMO_PASSWORD}`);
  await pool.end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
