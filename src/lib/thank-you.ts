import { z } from "zod";

export const thankYouSchema = z.object({
  title: z.string().trim().min(1, "Informe o título").max(120, "Máximo de 120 caracteres"),
  message: z.string().trim().min(1, "Informe a mensagem").max(600, "Máximo de 600 caracteres"),
  button_label: z.string().trim().min(1, "Informe o texto do botão").max(60, "Máximo de 60 caracteres"),
  button_url: z
    .string()
    .trim()
    .max(2000, "Máximo de 2000 caracteres")
    .refine((v) => v === "" || /^https:\/\/[^\s]+$/i.test(v), "Use um link começando com https://"),
});

export type ThankYouSettings = z.infer<typeof thankYouSchema>;

export const THANK_YOU_DEFAULTS: ThankYouSettings = {
  title: "Obrigado pela sua compra!",
  message: "Seu pagamento foi confirmado. Clique no botão abaixo para acessar o seu produto.",
  button_label: "Acessar meu produto",
  button_url: "",
};
