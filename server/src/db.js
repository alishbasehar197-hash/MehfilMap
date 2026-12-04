import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, "../data");
const dbPath = path.join(dataDir, "db.json");

const initial = { users: [], vendors: [], bookings: [] };

export function readDb() {
  fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(dbPath)) fs.writeFileSync(dbPath, JSON.stringify(initial, null, 2));
  return JSON.parse(fs.readFileSync(dbPath, "utf8"));
}

export function writeDb(db) {
  fs.mkdirSync(dataDir, { recursive: true });
  const temp = `${dbPath}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(db, null, 2));
  fs.renameSync(temp, dbPath);
}

export async function seedDb() {
  const db = readDb();
  const now = new Date().toISOString();
  if (!db.users.some(u => u.email === "admin@mehfilmap.test")) {
    db.users.push({ id: "user_admin", name: "MehfilMap Admin", email: "admin@mehfilmap.test", passwordHash: await bcrypt.hash("Admin123!", 12), role: "admin", createdAt: now });
  }
  if (!db.users.some(u => u.email === "vendor@mehfilmap.test")) {
    db.users.push({ id: "user_vendor", name: "Demo Event Studio", email: "vendor@mehfilmap.test", passwordHash: await bcrypt.hash("Vendor123!", 12), role: "vendor", createdAt: now });
  }
  if (!db.vendors.some(v => v.id === "vendor_demo")) {
    db.vendors.push({ id: "vendor_demo", userId: "user_vendor", businessName: "Demo Event Studio", category: "Decorators", city: "Multan", description: "Thoughtful event styling for birthdays, engagements and family celebrations.", phone: "0300 0000000", startingPrice: 15000, imageUrl: "https://images.unsplash.com/photo-1519741497674-611481863552?w=1200", packages: [{ name: "Celebration Setup", price: 15000, details: "Basic backdrop and table styling" }], eventTypes: ["Wedding", "Birthday", "Engagement", "Family Gathering"], approved: true, createdAt: now });
  }
  const samples = [
    ["Lahore Lens House","Photographers","Lahore","Wedding, Nikkah and portrait photography with elegant storytelling.",28000,"Wedding,Nikkah,Engagement"],
    ["Karachi Grand Decor","Decorators","Karachi","Modern stage, floral and venue decoration for memorable occasions.",35000,"Wedding,Mehndi,Walima,Birthday"],
    ["Islamabad Feast Co.","Caterers","Islamabad","Pakistani menus, live counters and family-event catering.",1800,"Wedding,Corporate Event,Family Gathering"],
    ["Peshawar Bridal Studio","Makeup Artists","Peshawar","Bridal and party makeup with consultation-led packages.",12000,"Wedding,Mehndi,Bridal Shower"],
    ["Faisalabad Moments","Videographers","Faisalabad","Event films, highlight reels and full-day coverage.",30000,"Wedding,Engagement,Birthday"],
    ["Multan Marquee & Events","Venues & Marquees","Multan","Event venue coordination and marquee arrangements.",80000,"Wedding,Walima,Corporate Event"],
    ["Quetta Bloom Decor","Florists","Quetta","Fresh floral styling, bouquets and table arrangements.",9000,"Wedding,Engagement,Anniversary"],
    ["Sialkot Sound & Lights","Lighting & Sound","Sialkot","Sound systems, stage lights and event technical support.",15000,"Wedding,Concert,Corporate Event"],
    ["Hyderabad Sweet Atelier","Cake Artists","Hyderabad","Custom celebration cakes and dessert tables.",5000,"Birthday,Anniversary,Baby Shower"],
    ["Bahawalpur Mehndi Art","Mehndi Artists","Bahawalpur","Traditional and contemporary bridal mehndi designs.",7000,"Mehndi,Mayun,Wedding"],
    ["Gujranwala Royal Cars","Transport & Cars","Gujranwala","Decorated wedding cars and event transport coordination.",10000,"Wedding,Nikkah,Engagement"],
    ["Sargodha Celebration Planners","Event Planners","Sargodha","Planning support for birthdays, family events and weddings.",20000,"Birthday,Wedding,Family Gathering"],
    ["Khanewal Creative Clicks","Photographers","Khanewal","Local event photography for family celebrations and portraits.",10000,"Wedding,Birthday,Graduation"],
    ["Abbottabad Mountain Moments","Photographers","Abbottabad","Outdoor event and couple photography in scenic settings.",22000,"Wedding,Engagement,Anniversary"],
    ["Sukkur Royal Caterers","Caterers","Sukkur","Traditional food service and event catering packages.",1600,"Wedding,Family Gathering,Corporate Event"],
    ["Gilgit Northern Lights Events","Event Planners","Gilgit","Small-event planning and decor coordination.",18000,"Wedding,Engagement,Family Gathering"]
  ];
  for (let i = 0; i < samples.length; i++) {
    const [businessName, category, city, description, startingPrice, eventList] = samples[i];
    if (!db.vendors.some(v => v.businessName === businessName)) db.vendors.push({
      id: `vendor_sample_${i+1}`, userId: null, businessName, category, city, description,
      phone: "", startingPrice, imageUrl: "https://images.unsplash.com/photo-1519741497674-611481863552?w=1200",
      packages: [{ name: "Starter Package", price: startingPrice, details: "Contact the vendor to confirm exact inclusions and availability." }],
      eventTypes: eventList.split(","), approved: true, demo: true, createdAt: now
    });
  }
  const demo = db.vendors.find(v => v.id === "vendor_demo");
  if (demo && !demo.eventTypes) demo.eventTypes = ["Wedding", "Birthday", "Engagement", "Family Gathering"];
  writeDb(db);
}
