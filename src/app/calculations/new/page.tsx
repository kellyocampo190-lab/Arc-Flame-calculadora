import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

import { CostCalculatorForm, type CalculationCopy } from "@/components/cost-calculator-form";
import { createClient } from "@/lib/supabase/server";

export default async function NewCalculationPage({
  searchParams,
}: {
  searchParams: Promise<{ copyFrom?: string }>;
}) {
  await connection();

  const supabase = await createClient();

  const { copyFrom } = await searchParams;
  let copy: CalculationCopy | undefined;
  if (copyFrom) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/login");

    const { data: source, error: sourceError } = await supabase
      .from("calculations")
      .select("piece_name, labour_hours, hourly_rate, packaging_cost, delivery_cost, other_expenses, profit_margin, sales_channel, channel_name, percentage_fee_rate, fixed_fee, recurring_cost, expected_sales")
      .eq("user_id", user.id)
      .eq("id", copyFrom)
      .maybeSingle();
    if (sourceError || !source) notFound();

    const { data: lines, error: linesError } = await supabase
      .from("calculation_materials")
      .select("id, material_id, material_name, unit, unit_cost, quantity")
      .eq("calculation_id", copyFrom)
      .order("id");
    if (linesError) throw new Error("The saved materials could not be loaded.");
    copy = {
      ...source,
      rows: lines.map(line => ({
        id: line.id,
        materialId: "saved",
        quantity: String(line.quantity),
        saved: { id: line.material_id, name: line.material_name, unit: line.unit, unit_cost: line.unit_cost },
      })),
    };
  }

  const { data: materials, error } = await supabase
    .from("materials")
    .select(
      "id, name, unit, unit_cost, is_active, updated_at",
    )
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    throw new Error(
      `Unable to load materials: ${error.message}`,
    );
  }

  const activeMaterials = (materials ?? []).map(
    ({ id, name, unit, unit_cost }) => ({
      id,
      name,
      unit,
      unit_cost,
    }),
  );

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-8 text-stone-900 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/dashboard"
          className="mb-5 inline-block text-sm font-medium text-amber-800 hover:text-amber-950"
        >
          ← Back to dashboard
        </Link>

        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-amber-700">
            Arc & Flame
          </p>

          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            {copy ? "Duplicate calculation" : "New cost calculation"}
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-stone-600">
            Calculate the materials, labour, expenses, fees
            and recommended selling price for a piece of
            jewellery.
          </p>
        </div>

        <CostCalculatorForm
          key={copyFrom ?? "new"}
          materials={activeMaterials}
          copy={copy}
        />
      </div>
    </main>
  );
}