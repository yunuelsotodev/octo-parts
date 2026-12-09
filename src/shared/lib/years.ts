import type { Option } from "@/shared/types/option";

export const getYears = (): Array<Option> => {
  const currentYear = new Date().getFullYear();
  const years: Option[] = [{ label: "Selecciona año", value: "" }];

  for (let index = 1980; index <= currentYear; index++) {
    years.push({ label: `${index}`, value: `${index}` });
  }

  return years;
};
