import { z } from "zod";
import { base } from "@/lib/orpc/base";

const productScrappOutputSchema = z.object({
  title: z.string(),
  price: z.string().nullable(),
  image: z.string().nullable(),
  url: z.string().nullable(),
});

export const scraperContract = {
  search: base
    .route({
      method: "POST",
      path: "/scraper/search",
      summary: "Buscar precios en tiendas externas",
      tags: ["Scraper"],
    })
    .input(
      z.object({
        name: z.string().min(1),
        model: z.string().nullable(),
        brand: z.string().nullable(),
        year: z.number().int().nullable(),
      }),
    )
    .output(z.array(productScrappOutputSchema)),
};
