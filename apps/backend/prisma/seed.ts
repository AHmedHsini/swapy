import {
  PrismaClient,
  UserRole,
  Campus,
  ItemCondition,
  ListingType,
  ListingStatus,
  SustainabilityAction,
  TransactionStatus,
  TransactionType,
  SkillLevel,
  HelpRequestStatus,
} from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import pg from "pg";

const pool = new pg.Pool({
  connectionString: process.env["DATABASE_URL"] ?? "",
  ssl: false,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

async function main() {
  console.log("Seeding Swapy Campus database...");

  await prisma.helpOffer.deleteMany();
  await prisma.helpRequest.deleteMany();
  await prisma.userSkill.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.userFeedback.deleteMany();
  await prisma.sustainabilityImpactEvent.deleteMany();
  await prisma.marketplaceTransaction.deleteMany();
  await prisma.feedback.deleteMany();
  await prisma.recommendationEvent.deleteMany();
  await prisma.trustScoreSnapshot.deleteMany();
  await prisma.repairTicket.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 12);

  const admin = await prisma.user.create({
    data: {
      firstName: "Admin",
      lastName: "Swapy",
      email: "admin@campus.edu",
      passwordHash,
      campus: Campus.MAIN,
      reputationScore: 5,
      totalPoints: 5000,
      role: UserRole.ADMIN,
    },
  });

  const sarah = await prisma.user.create({
    data: {
      id: "u1",
      firstName: "Sarah",
      lastName: "Chen",
      email: "sarah.chen@campus.edu",
      passwordHash,
      campus: Campus.ENGINEERING,
      reputationScore: 4.95,
      totalPoints: 1250,
      role: UserRole.STUDENT,
    },
  });

  const alex = await prisma.user.create({
    data: {
      id: "u2",
      firstName: "Alex",
      lastName: "Rodriguez",
      email: "alex.rodriguez@campus.edu",
      passwordHash,
      campus: Campus.SCIENCE,
      reputationScore: 4.8,
      totalPoints: 920,
      role: UserRole.STUDENT,
    },
  });

  const emma = await prisma.user.create({
    data: {
      id: "u3",
      firstName: "Emma",
      lastName: "Watson",
      email: "emma.watson@campus.edu",
      passwordHash,
      campus: Campus.MAIN,
      reputationScore: 4.7,
      totalPoints: 780,
      role: UserRole.STUDENT,
    },
  });

  const michael = await prisma.user.create({
    data: {
      id: "u4",
      firstName: "Michael",
      lastName: "Scott",
      email: "michael.scott@campus.edu",
      passwordHash,
      campus: Campus.BUSINESS,
      reputationScore: 4.1,
      totalPoints: 340,
      role: UserRole.STUDENT,
    },
  });

  console.log("Users created.");

  for (const [user, score, risk, completed, avg] of [
    [sarah, 4.95, "LOW", 28, 4.9],
    [alex, 4.8, "LOW", 19, 4.75],
    [emma, 4.7, "LOW", 14, 4.65],
    [michael, 4.1, "MEDIUM", 5, 4.0],
  ] as const) {
    await prisma.trustScoreSnapshot.create({
      data: {
        userId: user.id,
        score,
        riskLevel: risk,
        completedTransactions: completed,
        averageRating: avg,
      },
    });
  }

  const electronics = await prisma.category.create({
    data: { id: "c1", name: "Electronics", slug: "electronics" },
  });
  const books = await prisma.category.create({
    data: { id: "c2", name: "Books", slug: "books" },
  });
  await prisma.category.create({
    data: { id: "c3", name: "Home & Kitchen", slug: "home-kitchen" },
  });
  const tools = await prisma.category.create({
    data: { id: "c4", name: "Tools & Lab", slug: "tools-lab" },
  });
  const clothing = await prisma.category.create({
    data: { id: "c5", name: "Clothing", slug: "clothing" },
  });

  console.log("Categories created.");

  const arduino = await prisma.listing.create({
    data: {
      id: "l1",
      userId: sarah.id,
      categoryId: tools.id,
      title: "Arduino Uno Starter Kit",
      description: "Used for one semester in ECE 101. Includes board, breadboard, resistors, and sensors.",
      condition: ItemCondition.LIKE_NEW,
      listingType: ListingType.SALE,
      price: 15.0,
      location: "Engineering Quad",
      status: ListingStatus.PUBLISHED,
      imageUrl: "https://images.unsplash.com/photo-1553406830-ef2513450d76?w=400&h=200&fit=crop&auto=format",
    },
  });

  await prisma.listing.create({
    data: {
      id: "l2",
      userId: alex.id,
      categoryId: electronics.id,
      title: 'Dell 24" IPS Monitor',
      description: "Upgraded to a dual-monitor setup. Screen is in perfect condition, power cable included.",
      condition: ItemCondition.GOOD,
      listingType: ListingType.EXCHANGE,
      location: "Science Library",
      status: ListingStatus.PUBLISHED,
      imageUrl: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=200&fit=crop&auto=format",
    },
  });

  await prisma.listing.create({
    data: {
      id: "l3",
      userId: emma.id,
      categoryId: books.id,
      title: "Organic Chemistry Study Guide",
      description: "12th Edition textbook, has minor highlights but otherwise perfectly readable.",
      condition: ItemCondition.FAIR,
      listingType: ListingType.DONATION,
      location: "Main Campus Center",
      status: ListingStatus.PUBLISHED,
      imageUrl: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=200&fit=crop&auto=format",
    },
  });

  await prisma.listing.create({
    data: {
      id: "l4",
      userId: sarah.id,
      categoryId: books.id,
      title: "Calculus: Early Transcendentals",
      description: "Essential textbook. Donating to any student who needs it for Math 1A.",
      condition: ItemCondition.GOOD,
      listingType: ListingType.DONATION,
      location: "Science Library",
      status: ListingStatus.PUBLISHED,
      imageUrl: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=200&fit=crop&auto=format",
    },
  });

  await prisma.listing.create({
    data: {
      id: "l5",
      userId: alex.id,
      categoryId: tools.id,
      title: "Raspberry Pi 4 Starter Kit",
      description: "4GB model with case, power supply, and microSD. Perfect for IoT projects.",
      condition: ItemCondition.LIKE_NEW,
      listingType: ListingType.SALE,
      price: 45.0,
      location: "Block B Lab",
      status: ListingStatus.PUBLISHED,
      imageUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=200&fit=crop&auto=format",
    },
  });

  await prisma.listing.create({
    data: {
      id: "l6",
      userId: emma.id,
      categoryId: tools.id,
      title: "Ultrasonic Sensor Pack (HC-SR04)",
      description: "Set of 5 ultrasonic distance sensors. Looking to exchange for jumper wires or a motor driver.",
      condition: ItemCondition.GOOD,
      listingType: ListingType.EXCHANGE,
      location: "Engineering Building",
      status: ListingStatus.PUBLISHED,
      imageUrl: "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?w=400&h=200&fit=crop&auto=format",
    },
  });

  await prisma.listing.create({
    data: {
      id: "l7",
      userId: michael.id,
      categoryId: clothing.id,
      title: "Lab Coat + Safety Glasses",
      description: "Size M lab coat and clear safety glasses. Lightly used for one semester.",
      condition: ItemCondition.GOOD,
      listingType: ListingType.SALE,
      price: 12.0,
      location: "Block C",
      status: ListingStatus.PUBLISHED,
      imageUrl: "https://images.unsplash.com/photo-1532094348840-53f7a8fd914a?w=400&h=200&fit=crop&auto=format",
    },
  });

  console.log("Listings created.");

  // Demo completed sale so feedback/sustainability dashboards have data
  const completedTx = await prisma.marketplaceTransaction.create({
    data: {
      listingId: arduino.id,
      requesterId: alex.id,
      ownerId: sarah.id,
      transactionType: TransactionType.SALE,
      status: TransactionStatus.COMPLETED,
      agreedPrice: 15.0,
      scheduledLocation: "Engineering Quad",
      completedAt: new Date(),
    },
  });

  await prisma.listing.update({
    where: { id: arduino.id },
    data: { status: ListingStatus.COMPLETED },
  });

  await prisma.sustainabilityImpactEvent.createMany({
    data: [
      {
        userId: alex.id,
        listingId: arduino.id,
        transactionId: completedTx.id,
        action: SustainabilityAction.ITEM_REUSED,
        co2KgAvoided: 12,
        ewasteKgReduced: 1.5,
        waterLitersSaved: 300,
        moneySaved: 15,
      },
      {
        userId: sarah.id,
        listingId: arduino.id,
        transactionId: completedTx.id,
        action: SustainabilityAction.ITEM_REUSED,
        co2KgAvoided: 12,
        ewasteKgReduced: 1.5,
        waterLitersSaved: 300,
        moneySaved: 15,
      },
      {
        userId: emma.id,
        action: SustainabilityAction.ITEM_DONATED,
        co2KgAvoided: 2,
        ewasteKgReduced: 0,
        waterLitersSaved: 50,
        moneySaved: 25,
      },
      {
        userId: admin.id,
        action: SustainabilityAction.DEVICE_REPAIRED,
        co2KgAvoided: 8,
        ewasteKgReduced: 2,
        waterLitersSaved: 100,
        moneySaved: 40,
      },
    ],
  });

  console.log("Demo transactions and impact events created.");

  const soldering = await prisma.skill.create({
    data: { name: "Soldering", slug: "soldering", category: "Electronics" },
  });
  const coding = await prisma.skill.create({
    data: { name: "Debugging / Coding", slug: "debugging-coding", category: "Software" },
  });
  const printing = await prisma.skill.create({
    data: { name: "3D Printing", slug: "3d-printing", category: "Fabrication" },
  });
  const circuit = await prisma.skill.create({
    data: { name: "Circuit Design", slug: "circuit-design", category: "Electronics" },
  });
  const laptopRepair = await prisma.skill.create({
    data: { name: "Laptop Repair", slug: "laptop-repair", category: "Hardware" },
  });

  await prisma.userSkill.createMany({
    data: [
      {
        userId: sarah.id,
        skillId: soldering.id,
        level: SkillLevel.EXPERT,
        bio: "Can reflow SMD and through-hole for Arduino kits.",
        isAvailable: true,
      },
      {
        userId: sarah.id,
        skillId: circuit.id,
        level: SkillLevel.ADVANCED,
        bio: "Helps with sensor wiring and breadboard debugging.",
        isAvailable: true,
      },
      {
        userId: alex.id,
        skillId: coding.id,
        level: SkillLevel.ADVANCED,
        bio: "Python/C++ help for embedded projects.",
        isAvailable: true,
      },
      {
        userId: emma.id,
        skillId: printing.id,
        level: SkillLevel.INTERMEDIATE,
        bio: "Campus makerspace access — PLA prints overnight.",
        isAvailable: true,
      },
      {
        userId: michael.id,
        skillId: laptopRepair.id,
        level: SkillLevel.INTERMEDIATE,
        bio: "Thermal paste, fan swaps, SSD upgrades.",
        isAvailable: true,
      },
    ],
  });

  const helpReq = await prisma.helpRequest.create({
    data: {
      userId: alex.id,
      skillId: soldering.id,
      title: "Need help soldering a motor driver",
      description: "My L298N module joints keep cracking. Looking for someone with a good iron to rework it this week.",
      location: "Engineering Lab 2",
      status: HelpRequestStatus.OPEN,
    },
  });

  await prisma.helpRequest.create({
    data: {
      userId: emma.id,
      skillId: laptopRepair.id,
      title: "Laptop fan is screaming under load",
      description: "Dell XPS gets very loud after 10 minutes of compiling. Need someone to open and clean/replace the fan.",
      location: "Library commons",
      status: HelpRequestStatus.OPEN,
    },
  });

  await prisma.helpOffer.create({
    data: {
      helpRequestId: helpReq.id,
      helperId: sarah.id,
      message: "I can help Thursday evening in Lab 2 — bring flux and the board.",
    },
  });

  await prisma.helpRequest.update({
    where: { id: helpReq.id },
    data: { status: HelpRequestStatus.MATCHED },
  });

  console.log("Skills and community help data created.");
  console.log("Database seeded successfully!");
  console.log("Login: sarah.chen@campus.edu / password123 (or admin@campus.edu)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
