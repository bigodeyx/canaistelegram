import * as React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { FAQ } from "@/lib/article-faqs";

export function ArticleFAQ({ faqs }: { faqs: FAQ[] }) {
  if (!faqs?.length) return null;
  return (
    <section className="not-prose mt-12 rounded-2xl border border-border bg-secondary/30 p-6 sm:p-8">
      <h2 className="font-display text-2xl font-bold">Perguntas frequentes</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Dúvidas comuns de quem está pesquisando sobre este tema no Telegram.
      </p>
      <Accordion type="single" collapsible className="mt-4">
        {faqs.map((f, i) => (
          <AccordionItem key={i} value={`faq-${i}`}>
            <AccordionTrigger className="text-left text-base font-semibold">
              {f.question}
            </AccordionTrigger>
            <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
              {f.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
