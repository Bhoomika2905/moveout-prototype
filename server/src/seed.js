// Seeds sample sellers and about 100 listings (active and sold) so browsing and price
// suggestions work from day one. Run with: npm run seed
// Only seeded sample data is replaced; real accounts and their listings are left alone.
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { User } from './models/User.js';
import { Listing } from './models/Listing.js';
import { Conversation } from './models/Conversation.js';
import { Message } from './models/Message.js';
import { AREAS, ART_FOR, todayISO } from './lib/constants.js';

const SELLERS = ['Priya S.', 'Marcus T.', 'Hannah L.', 'Daniel O.', 'Sofia M.', 'Kevin W.', 'Aisha B.', 'Leo R.', 'Nina P.', 'Grace H.', 'Omar F.', 'Ella J.'];

// [title, category, condition, price, art, description]
const ITEMS = [
  ['IKEA Linnmon desk, white', 'Desks', 'Good', 40, 'desk', '47" x 24" tabletop on adjustable legs. A couple of small marks near the edge, otherwise clean. I can help carry it to your car.'],
  ['Solid oak writing desk', 'Desks', 'Like new', 85, 'desk', 'Heavy solid oak with two drawers. Bought in August, barely used. Needs two people to move.'],
  ['Compact corner desk', 'Desks', 'Fair', 30, 'desk', 'Fits in a dorm corner. One leg cap is missing so it sits slightly uneven; a folded napkin fixes it.'],
  ['Standing desk converter', 'Desks', 'New', 45, 'desk', 'Still in the box. Sits on top of any desk and lifts with a spring.'],
  ['Small study desk with shelf', 'Desks', 'Good', 35, 'desk', 'Shelf above the desktop for books. Light scratches on top.'],
  ['Folding laptop desk', 'Desks', 'Good', 15, 'desk', 'Folds flat for storage. Good for small rooms.'],
  ['L-shaped desk, black', 'Desks', 'Good', 55, 'desk', 'Big enough for two monitors. Comes apart with an Allen key.'],
  ['Kids-size desk, pine', 'Desks', 'Fair', 20, 'desk', 'Older and a bit wobbly but sturdy enough for a printer stand.'],
  ['Glass-top computer desk', 'Desks', 'Good', 48, 'desk', 'Tempered glass top with a keyboard tray. No chips.'],
  ['Mini-fridge, 3.2 cu ft', 'Appliances', 'Good', 60, 'fridge', 'Small freezer compartment, keeps drinks cold. Defrosted and cleaned.'],
  ['Microwave, 700 W', 'Appliances', 'Good', 20, 'microwave', 'Works perfectly, turntable included. Fits on a mini-fridge.'],
  ['Mini-fridge with freezer, black', 'Appliances', 'Like new', 75, 'fridge', 'Used one semester. Separate freezer door.'],
  ['Electric kettle', 'Appliances', 'Good', 10, 'microwave', 'Boils fast, auto shut-off.'],
  ['Compact microwave, white', 'Appliances', 'Fair', 15, 'microwave', 'A few stains inside the door that won\'t come off. Heats fine.'],
  ['Air fryer, 4 qt', 'Appliances', 'Like new', 40, 'microwave', 'Used a handful of times. Basket is non-stick and clean.'],
  ['Box fan', 'Appliances', 'Good', 12, 'fridge', 'Three speeds, quiet on low.'],
  ['Rolling desk chair, mesh back', 'Seating', 'Good', 35, 'chair', 'Height adjusts, wheels roll smoothly. Armrests included.'],
  ['Futon with mattress', 'Seating', 'Good', 90, 'futon', 'Folds flat into a full-size bed. Mattress cover was washed last week.'],
  ['Black office chair', 'Seating', 'Good', 25, 'chair', 'Padded seat, tilts back. Small scuff on one arm.'],
  ['Bean bag chair, gray', 'Seating', 'Like new', 30, 'chair', 'Large size, refilled in October.'],
  ['Gaming chair, red', 'Seating', 'Fair', 40, 'chair', 'Some peeling on the armrests. Recline still works.'],
  ['Folding chairs (set of 2)', 'Seating', 'Good', 15, 'chair', 'Metal folding chairs, handy for guests.'],
  ['Loveseat, navy', 'Seating', 'Good', 70, 'futon', 'Comfortable two-seater. No stains or tears. You pick up.'],
  ['Desk stool, adjustable', 'Seating', 'Good', 18, 'chair', 'Spins and adjusts height.'],
  ['24" Dell monitor with HDMI cable', 'Electronics', 'Like new', 70, 'monitor', '1080p, no dead pixels. Comes with stand and a 6 ft HDMI cable.'],
  ['27" LG monitor', 'Electronics', 'Good', 90, 'monitor', '1440p, a small scratch on the bezel that you can\'t see when on.'],
  ['Bluetooth speaker', 'Electronics', 'Good', 20, 'monitor', 'Battery lasts about 8 hours. Charging cable included.'],
  ['Wireless keyboard and mouse', 'Electronics', 'Like new', 25, 'monitor', 'Logitech set, batteries included.'],
  ['TI-84 Plus calculator', 'Electronics', 'Good', 55, 'monitor', 'Works perfectly, new batteries. Required for MATH 220.'],
  ['32" TV with remote', 'Electronics', 'Good', 80, 'monitor', '720p, works great for a dorm. Wall mount screws included.'],
  ['Power strip with USB ports', 'Electronics', 'Like new', 8, 'monitor', 'Six outlets and two USB ports, surge protected.'],
  ['CS 225 textbook bundle (3 books)', 'Textbooks', 'Good', 30, 'books', 'Some highlighting in chapters 1 to 4. Selling as a set.'],
  ['Calculus: Early Transcendentals', 'Textbooks', 'Good', 35, 'books', 'Stewart 8th edition. Clean pages, worn cover.'],
  ['ECON 102 textbook', 'Textbooks', 'Like new', 40, 'books', 'No highlighting. Access code not included.'],
  ['CHEM 102 lab manual', 'Textbooks', 'Fair', 10, 'books', 'Some pages filled in, still useful for reference.'],
  ['PSYC 100 textbook', 'Textbooks', 'Good', 25, 'books', 'Light pencil notes in the margins.'],
  ['Physics 211 textbook', 'Textbooks', 'Good', 30, 'books', 'University Physics, 15th edition.'],
  ['Intro to Algorithms (CLRS)', 'Textbooks', 'Like new', 45, 'books', 'Hardcover, barely opened.'],
  ['LED desk lamp', 'Lighting', 'Like new', 10, 'lamp', 'Three brightness levels, USB charging port in the base.'],
  ['Floor lamp, 5 ft', 'Lighting', 'Good', 15, 'lamp', 'Warm white bulb included.'],
  ['String lights, 33 ft', 'Lighting', 'Like new', 6, 'lamp', 'Plug-in fairy lights with a remote.'],
  ['Clip-on reading light', 'Lighting', 'Good', 5, 'lamp', 'Clips to a bed frame or shelf.'],
  ['Area rug, 5 x 7 ft', 'Decor', 'Fair', 15, 'rug', 'Gray and white pattern. One faint stain near the corner.'],
  ['Full-length mirror', 'Decor', 'Good', 20, 'rug', 'Over-the-door mirror, hooks included.'],
  ['Wall tapestry', 'Decor', 'Like new', 8, 'rug', 'Mountain print, 60 x 50 in.'],
  ['Throw pillows (set of 3)', 'Decor', 'Good', 10, 'rug', 'Washed covers, neutral colors.'],
  ['Round rug, 4 ft', 'Decor', 'Good', 18, 'rug', 'Soft and low pile, vacuumed weekly.'],
  ['Single-speed bike, 54 cm', 'Bikes', 'Good', 120, 'bike', 'New chain in September. U-lock included.'],
  ['Hybrid bike, 21 speed', 'Bikes', 'Good', 140, 'bike', 'Recently tuned. Front light included.'],
  ['Cruiser bike with basket', 'Bikes', 'Fair', 70, 'bike', 'Rust on the chain guard; rides fine.'],
  ['Bike U-lock', 'Bikes', 'Like new', 15, 'bike', 'Kryptonite lock with two keys.'],
  ['Shower caddy and towels', 'Other', 'Good', 8, 'rug', 'Caddy plus two bath towels, washed.'],
  ['Storage bins (set of 4)', 'Other', 'Good', 12, 'rug', 'Plastic bins with lids, fit under a lofted bed.'],
  ['Laundry hamper', 'Other', 'Good', 5, 'rug', 'Collapsible fabric hamper.'],
  ['Twin XL sheet set', 'Other', 'Like new', 12, 'rug', 'Fits dorm mattresses. Washed.'],
  ['Ironing board and iron', 'Other', 'Good', 15, 'rug', 'Full-size board, steam iron works.'],
];

// Extra price points per category/condition so each common case has comparables, including sold ones.
const EXTRA = [
  ...[30, 38, 42, 45, 48, 60].map((p) => ['Desks', 'Good', p]), ['Desks', 'Like new', 70], ['Desks', 'Fair', 25],
  ['Appliances', 'Good', 55], ['Appliances', 'Good', 65], ['Appliances', 'Fair', 35], ['Appliances', 'New', 95],
  ...[20, 30, 45].map((p) => ['Seating', 'Good', p]), ['Seating', 'Like new', 50],
  ...[20, 25, 35].map((p) => ['Textbooks', 'Good', p]),
  ['Electronics', 'Like new', 60], ['Electronics', 'Like new', 80], ['Electronics', 'Good', 50],
  ['Bikes', 'Good', 100], ['Bikes', 'Good', 130], ['Decor', 'Fair', 10], ['Decor', 'Fair', 20],
  ['Lighting', 'Good', 12], ['Other', 'Good', 10],
];
const EXTRA_TITLE = {
  Desks: 'Simple study desk', Appliances: 'Mini-fridge', Seating: 'Desk chair', Textbooks: 'Used course textbook',
  Electronics: 'Computer monitor', Bikes: 'Commuter bike', Decor: 'Small area rug', Lighting: 'Desk lamp', Other: 'Dorm storage set',
};

// Small deterministic random generator so every seed run looks the same.
let s = 409;
const rand = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return todayISO(d); };

await mongoose.connect(config.mongoUri, { dbName: config.mongoDb });
const old = await User.find({ isSample: true }, { _id: 1 });
const oldIds = old.map((u) => u._id);
const oldListings = await Listing.find({ seller: { $in: oldIds } }, { _id: 1 });
const convs = await Conversation.find({ listing: { $in: oldListings.map((l) => l._id) } }, { _id: 1 });
await Message.deleteMany({ conversation: { $in: convs.map((c) => c._id) } });
await Conversation.deleteMany({ _id: { $in: convs.map((c) => c._id) } });
await Listing.deleteMany({ seller: { $in: oldIds } });
await User.deleteMany({ isSample: true });

// Sample sellers can't log in: their password is a random value nobody knows.
const unusable = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
const sellers = await User.insertMany(SELLERS.map((name) => ({
  name,
  email: `${name.toLowerCase().replace(/[^a-z]/g, '')}.sample@illinois.edu`,
  passwordHash: unusable,
  isSample: true,
})));

const areas = Object.keys(AREAS);
const docs = [];
ITEMS.forEach(([title, cat, cond, price, art, desc], i) => {
  docs.push({
    seller: sellers[i % sellers.length]._id, title, cat, cond, price, art, desc,
    area: pick(areas), moveout: addDays(3 + Math.floor(rand() * 18)), tone: (i % 4) + 1,
    status: rand() < 0.08 ? 'Pending' : 'Available',
    createdAt: new Date(Date.now() - Math.floor(rand() * 7 * 864e5)),
  });
});
EXTRA.forEach(([cat, cond, price], i) => {
  const sold = i % 2 === 0;
  docs.push({
    seller: pick(sellers)._id, title: EXTRA_TITLE[cat], cat, cond, price, art: ART_FOR[cat],
    desc: `${cond} condition. Pickup only.`, area: pick(areas),
    moveout: sold ? addDays(-Math.floor(rand() * 120) - 1) : addDays(5 + Math.floor(rand() * 14)),
    tone: (i % 4) + 1, status: sold ? 'Sold' : 'Available', soldAt: sold ? new Date(Date.now() - rand() * 120 * 864e5) : undefined,
    createdAt: new Date(Date.now() - Math.floor(rand() * 10 * 864e5)),
  });
});
await Listing.insertMany(docs, { timestamps: false });
const active = docs.filter((d) => d.status !== 'Sold').length;
console.log(`[seed] ${sellers.length} sample sellers, ${docs.length} listings (${active} active, ${docs.length - active} sold for price history).`);
await mongoose.disconnect();
