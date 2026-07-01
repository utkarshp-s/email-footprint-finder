"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Search, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lookupRequestSchema } from "@/utils/validators";

type FormValues = z.infer<typeof lookupRequestSchema>;

interface SearchFormProps {
  isLoading: boolean;
  suggestions: string[];
  onLookup: (email: string) => Promise<void> | void;
}

export function SearchForm({ isLoading, suggestions, onLookup }: SearchFormProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(lookupRequestSchema),
    defaultValues: {
      email: ""
    }
  });

  return (
    <form
      className="space-y-3"
      onSubmit={form.handleSubmit(async (values) => {
        await onLookup(values.email);
        form.setValue("email", values.email);
      })}
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <ShieldCheck className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" />
          <Input
            id="email-search"
            type="email"
            inputMode="email"
            autoComplete="email"
            list="email-suggestions"
            placeholder="Enter an email address"
            className="pl-9"
            aria-invalid={Boolean(form.formState.errors.email)}
            {...form.register("email")}
          />
          <datalist id="email-suggestions">
            {suggestions.map((email) => (
              <option key={email} value={email} />
            ))}
          </datalist>
        </div>
        <Button type="submit" size="lg" disabled={isLoading} className="sm:w-40">
          <Search />
          {isLoading ? "Looking..." : "Lookup"}
        </Button>
      </div>
      {form.formState.errors.email ? (
        <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
      ) : null}
    </form>
  );
}
