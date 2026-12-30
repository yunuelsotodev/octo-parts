import { eq } from "drizzle-orm";
import { auth } from "@/infrastructure/auth/auth";
import { db } from "@/infrastructure/persistence/drizzle/client";
import {
  accounts,
  brands,
  models,
  sessions,
  users,
} from "@/infrastructure/persistence/drizzle/schema";

const carBrandsWithModels = [
  {
    brand: "Volkswagen",
    models: ["Gol", "Jetta", "Golf", "Beetle", "Pointer", "Passat", "T-Cross", "Nivus", "Taos", "Tiguan", "Virtus", "Polo", "Vento", "Amarok", "Transporter"],
  },
  {
    brand: "Chevrolet",
    models: ["Corsa", "Chevy", "Aveo", "Spark", "Sonic", "Cruze", "Malibu", "Silverado", "Cheyenne", "S10", "Tracker", "Captiva", "Trax", "Equinox", "Suburban", "Tahoe", "Onix", "Cavalier"],
  },
  {
    brand: "Nissan",
    models: ["Tsuru", "Sentra", "Versa", "March", "Altima", "Maxima", "Tiida", "NP300", "Frontier", "X-Trail", "Kicks", "Pathfinder", "Murano", "Rogue", "Juke"],
  },
  {
    brand: "Ford",
    models: ["Fiesta", "Focus", "Fusion", "Mustang", "Escape", "Explorer", "Expedition", "Ranger", "F-150", "EcoSport", "Edge", "Maverick"],
  },
  {
    brand: "Toyota",
    models: ["Corolla", "Camry", "Yaris", "Prius", "RAV4", "Hilux", "Tacoma", "Tundra", "Highlander", "Sienna", "Land Cruiser", "Corolla Cross"],
  },
  {
    brand: "Honda",
    models: ["Civic", "Accord", "City", "Fit", "CR-V", "HR-V", "Pilot", "Ridgeline"],
  },
  {
    brand: "Mazda",
    models: ["Mazda2", "Mazda3", "Mazda6", "CX-3", "CX-30", "CX-5", "CX-50", "CX-9", "MX-5 Miata"],
  },
  {
    brand: "Hyundai",
    models: ["Grand i10", "Accent", "Elantra", "Sonata", "Tucson", "Santa Fe", "Creta", "Palisade"],
  },
  {
    brand: "Kia",
    models: ["Rio", "Forte", "K3", "Optima", "Stinger", "Seltos", "Sportage", "Sorento", "Telluride", "Soul"],
  },
  {
    brand: "Renault",
    models: ["Clio", "Megane", "Logan", "Sandero", "Duster", "Captur", "Kwid", "Kangoo"],
  },
  {
    brand: "SEAT",
    models: ["Ibiza", "León", "Toledo", "Arona", "Ateca", "Tarraco"],
  },
  {
    brand: "Fiat",
    models: ["Uno", "Mobi", "Argo", "Cronos", "Pulse", "Fastback", "Palio", "Strada"],
  },
  {
    brand: "Jeep",
    models: ["Wrangler", "Grand Cherokee", "Cherokee", "Renegade", "Compass", "Gladiator"],
  },
  {
    brand: "Dodge",
    models: ["Attitude", "Charger", "Challenger", "Durango", "Ram"],
  },
] as const;

const seed = async () => {
  await db.delete(sessions);
  await db.delete(accounts);
  await db.delete(users);
  await db.delete(models);
  await db.delete(brands);

  await auth.api.signUpEmail({
    body: {
      name: "Brian Soto",
      email: "brian.yunuel.soto.sanchez@gmail.com",
      password: "Brian.12345",
    },
  });

  await db
    .update(users)
    .set({ role: "admin", emailVerified: true })
    .where(
      eq(users.email, "brian.yunuel.soto.sanchez@gmail.com"),
    );

  await db.transaction(async (tx) => {
    for (const item of carBrandsWithModels) {
      const [brand] = await tx
        .insert(brands)
        .values({ name: item.brand })
        .returning({ id: brands.id });

      await tx.insert(models).values(
        item.models.map((model) => ({
          name: model,
          brandId: brand.id,
        })),
      );
    }
  });
};

seed()
  .then(() => {
    console.log("El seed se ejecuto con exito");
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
