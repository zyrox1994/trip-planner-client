"use client";

import { useMemo, useState } from "react";
import { Plus, ReceiptText, Trash2, Users } from "lucide-react";
import { ExpenseEntry, TravelerProfile } from "@/types/trip";

interface ExpenseManagerProps {
	effectiveTravelers: number;
	travelerProfile: TravelerProfile;
	expenses: ExpenseEntry[];
	onAddExpense: (expense: ExpenseEntry) => void;
	onRemoveExpense: (expenseId: string) => void;
}

const CATEGORIES: ExpenseEntry["category"][] = [
	"stay",
	"transport",
	"food",
	"activity",
	"other",
];

export function ExpenseManager({
	effectiveTravelers,
	travelerProfile,
	expenses,
	onAddExpense,
	onRemoveExpense,
}: ExpenseManagerProps) {
	const [description, setDescription] = useState("");
	const [amount, setAmount] = useState("");
	const [paidByTraveler, setPaidByTraveler] = useState(1);
	const [category, setCategory] =
		useState<ExpenseEntry["category"]>("food");

	const canSplit =
		travelerProfile === "couple" || travelerProfile === "group";

	const totalExpenses = useMemo(
		() => expenses.reduce((total, expense) => total + expense.amount, 0),
		[expenses],
	);

	const perPerson = totalExpenses / effectiveTravelers;
	const safePaidByTraveler = Math.min(
		paidByTraveler,
		effectiveTravelers,
	);

	const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const parsedAmount = Number(amount);
		if (!description.trim() || parsedAmount <= 0) return;

		onAddExpense({
			id: `${Date.now()}-${description}`,
			description: description.trim(),
			amount: parsedAmount,
			paidByTraveler: safePaidByTraveler,
			category,
		});
		setDescription("");
		setAmount("");
	};

	if (!canSplit) return null;

	return (
		<section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<div className="flex items-center gap-2">
						<ReceiptText className="w-5 h-5 text-blue-700" />
						<h2 className="text-lg font-extrabold text-slate-950">
							Add & split expenses
						</h2>
					</div>
					<p className="mt-1 text-xs text-slate-500">
						Add a purchase and split it equally across the travellers.
					</p>
				</div>
				<div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-2 text-right">
					<p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
						Per traveler
					</p>
					<p className="text-lg font-black text-blue-900">
						₹{perPerson.toLocaleString("en-IN")}
					</p>
				</div>
			</div>

			<form
				onSubmit={handleSubmit}
				className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
			>
				<label className="lg:col-span-4">
					<span className="text-xs font-bold text-slate-600">Expense</span>
					<input
						value={description}
						onChange={(event) => setDescription(event.target.value)}
						placeholder="Dinner, toll, ticket..."
						className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600"
					/>
				</label>
				<label className="lg:col-span-2">
					<span className="text-xs font-bold text-slate-600">Amount</span>
					<input
						type="number"
						min="1"
						value={amount}
						onChange={(event) => setAmount(event.target.value)}
						placeholder="₹"
						className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600"
					/>
				</label>
				<label className="lg:col-span-2">
					<span className="text-xs font-bold text-slate-600">Paid by</span>
					<select
						value={safePaidByTraveler}
						onChange={(event) => setPaidByTraveler(Number(event.target.value))}
						className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white outline-none focus:border-blue-600"
					>
						{Array.from({ length: effectiveTravelers }, (_, index) => (
							<option key={index + 1} value={index + 1}>
								Traveler {index + 1}
							</option>
						))}
					</select>
				</label>
				<label className="lg:col-span-2">
					<span className="text-xs font-bold text-slate-600">Category</span>
					<select
						value={category}
						onChange={(event) =>
							setCategory(event.target.value as ExpenseEntry["category"])
						}
						className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white capitalize outline-none focus:border-blue-600"
					>
						{CATEGORIES.map((item) => (
							<option key={item} value={item}>
								{item}
							</option>
						))}
					</select>
				</label>
				<button
					type="submit"
					className="lg:col-span-2 mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 text-white px-4 py-2.5 text-sm font-bold hover:bg-slate-800"
				>
					<Plus className="w-4 h-4" />
					Add expense
				</button>
			</form>

			{expenses.length > 0 && (
				<div className="mt-5 space-y-2">
					<div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
						<Users className="w-4 h-4" />
						Shared expenses
					</div>
					{expenses.map((expense) => (
						<div
							key={expense.id}
							className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
						>
							<div className="min-w-0">
								<p className="font-bold text-slate-900 truncate">
									{expense.description}
								</p>
								<p className="text-xs text-slate-500">
									Paid by Traveler {expense.paidByTraveler} ·{" "}
									{expense.category} · ₹
									{(expense.amount / effectiveTravelers).toLocaleString(
										"en-IN",
									)}{" "}
									each
								</p>
							</div>
							<div className="flex items-center gap-3 shrink-0">
								<span className="font-extrabold text-slate-950">
									₹{expense.amount.toLocaleString("en-IN")}
								</span>
								<button
									type="button"
									onClick={() => onRemoveExpense(expense.id)}
									aria-label={`Remove ${expense.description}`}
									className="w-8 h-8 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 flex items-center justify-center"
								>
									<Trash2 className="w-4 h-4" />
								</button>
							</div>
						</div>
					))}
				</div>
			)}
		</section>
	);
}
