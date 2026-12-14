"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
	ArrowLeft,
	Compass,
	Mail,
	MapPin,
	Phone,
	User,
} from "lucide-react";
import { AuthUser } from "@/types/trip";

interface AuthScreenProps {
	initialMode?: "login" | "signup";
	onBack: () => void;
	onAuthenticated: (user: AuthUser) => void;
}

export function AuthScreen({
	initialMode = "login",
	onBack,
	onAuthenticated,
}: AuthScreenProps) {
	const [mode, setMode] = useState<"login" | "signup">(initialMode);
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [phone, setPhone] = useState("");
	const [address, setAddress] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");

	const authenticate = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError("");

		if (!email.includes("@") || password.length < 6) {
			setError("Enter a valid email and a password with at least 6 characters.");
			return;
		}

		if (mode === "signup" && (!name.trim() || !phone.trim() || !address.trim())) {
			setError("Please complete your name, phone, and address.");
			return;
		}

		onAuthenticated({
			name: name.trim() || email.split("@")[0],
			email,
			phone,
			address,
			provider: "email",
		});
	};

	const continueWithGoogle = () => {
		onAuthenticated({
			name: "Google Traveler",
			email: "traveler@gmail.com",
			phone: "",
			address: "",
			provider: "google",
		});
	};

	return (
		<div className="min-h-screen bg-slate-50">
			<header className="border-b border-slate-200 bg-white">
				<div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between">
					<button
						type="button"
						onClick={onBack}
						className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-950"
					>
						<ArrowLeft className="w-4 h-4" />
						Back
					</button>
					<div className="flex items-center gap-2">
						<div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
							<Compass className="w-4 h-4" />
						</div>
						<span className="font-extrabold text-slate-950">WanderSpark</span>
					</div>
				</div>
			</header>

			<main className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-16">
				<div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
					<section className="lg:col-span-5">
						<p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
							Your travel account
						</p>
						<h1 className="mt-3 text-3xl sm:text-4xl font-black text-slate-950">
							{mode === "signup"
								? "Create your WanderSpark account"
								: "Welcome back"}
						</h1>
						<p className="mt-3 text-sm leading-relaxed text-slate-600">
							Save your trips, keep an expense history, and share completed
							journeys with your travel group.
						</p>
						<div className="mt-6 rounded-2xl bg-slate-950 text-white p-5">
							<p className="text-sm font-bold">Mock account experience</p>
							<p className="mt-1 text-xs leading-relaxed text-slate-300">
								This prototype stores account details only in this browser.
								Real authentication will be connected to the Python backend.
							</p>
						</div>
					</section>

					<section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-sm">
						<div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl">
							<button
								type="button"
								onClick={() => {
									setMode("login");
									setError("");
								}}
								className={`rounded-lg py-2 text-sm font-bold ${
									mode === "login"
										? "bg-white text-slate-950 shadow-sm"
										: "text-slate-500"
								}`}
							>
								Log in
							</button>
							<button
								type="button"
								onClick={() => {
									setMode("signup");
									setError("");
								}}
								className={`rounded-lg py-2 text-sm font-bold ${
									mode === "signup"
										? "bg-white text-slate-950 shadow-sm"
										: "text-slate-500"
								}`}
							>
								Sign up
							</button>
						</div>

						<button
							type="button"
							onClick={continueWithGoogle}
							className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
						>
							<Mail className="w-4 h-4 text-blue-700" />
							Continue with Google (demo)
						</button>

						<div className="my-5 flex items-center gap-3 text-xs text-slate-400">
							<span className="h-px flex-1 bg-slate-200" />
							or use email
							<span className="h-px flex-1 bg-slate-200" />
						</div>

						<form onSubmit={authenticate} className="space-y-4">
							{mode === "signup" && (
								<>
									<label className="block">
										<span className="text-xs font-bold text-slate-600">
											Full name
										</span>
										<div className="mt-1.5 relative">
											<User className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
											<input
												value={name}
												onChange={(event) => setName(event.target.value)}
												className="w-full rounded-xl border border-slate-300 pl-10 pr-3 py-2.5 text-sm outline-none focus:border-blue-600"
												placeholder="Your full name"
											/>
										</div>
									</label>
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
										<label>
											<span className="text-xs font-bold text-slate-600">
												Phone
											</span>
											<div className="mt-1.5 relative">
												<Phone className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
												<input
													value={phone}
													onChange={(event) => setPhone(event.target.value)}
													className="w-full rounded-xl border border-slate-300 pl-10 pr-3 py-2.5 text-sm outline-none focus:border-blue-600"
													placeholder="+91..."
												/>
											</div>
										</label>
										<label>
											<span className="text-xs font-bold text-slate-600">
												Address
											</span>
											<div className="mt-1.5 relative">
												<MapPin className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
												<input
													value={address}
													onChange={(event) =>
														setAddress(event.target.value)
													}
													className="w-full rounded-xl border border-slate-300 pl-10 pr-3 py-2.5 text-sm outline-none focus:border-blue-600"
													placeholder="City, state"
												/>
											</div>
										</label>
									</div>
								</>
							)}

							<label className="block">
								<span className="text-xs font-bold text-slate-600">
									Email address
								</span>
								<div className="mt-1.5 relative">
									<Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
									<input
										type="email"
										value={email}
										onChange={(event) => setEmail(event.target.value)}
										className="w-full rounded-xl border border-slate-300 pl-10 pr-3 py-2.5 text-sm outline-none focus:border-blue-600"
										placeholder="you@example.com"
									/>
								</div>
							</label>

							<label className="block">
								<span className="text-xs font-bold text-slate-600">
									Password
								</span>
								<input
									type="password"
									value={password}
									onChange={(event) => setPassword(event.target.value)}
									className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600"
									placeholder="At least 6 characters"
								/>
							</label>

							{error && (
								<p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
									{error}
								</p>
							)}

							<button
								type="submit"
								className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700"
							>
								{mode === "signup" ? "Create account" : "Log in"}
							</button>
						</form>
					</section>
				</div>
			</main>
		</div>
	);
}
