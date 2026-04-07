import { type ChangeEvent, useEffect, useMemo, useState } from "react";

import { getDownPayment, getEmiBreakDown, type RiskFactor } from "./lib/emiCalculator";

type Step = 1 | 2;

interface RiskOption {
	value: RiskFactor;
	label: string;
	note: string;
}

interface PaymentTermOption {
	value: number;
	label: string;
}

const riskOptions: RiskOption[] = [
	{ value: "low", label: "Low", note: "Preferred customer profile" },
	{ value: "medium", label: "Medium", note: "Balanced repayment risk" },
	{ value: "high", label: "High", note: "Higher exposure margin" },
];

const paymentTerms: PaymentTermOption[] = [
	{ value: 1, label: "1 Month" },
	{ value: 2, label: "2 Months" },
	{ value: 3, label: "3 Months" },
	{ value: 4, label: "4 Months" },
	{ value: 5, label: "5 Months" },
	{ value: 6, label: "6 Months" },
];

function formatCurrency(value: number): string {
	return new Intl.NumberFormat("en-PK", {
		style: "currency",
		currency: "BDT",
		maximumFractionDigits: 0,
	}).format(Number.isFinite(value) ? value : 0);
}

export default function App() {
	const [step, setStep] = useState<Step>(1);
	const [price, setPrice] = useState<string>("");
	const [riskFactor, setRiskFactor] = useState<RiskFactor>("medium");
	const [downPayment, setDownPayment] = useState<string>("");
	const [paymentTerm, setPaymentTerm] = useState<number>(3);
	const [idCardPreview, setIdCardPreview] = useState<string>("");
	const [submitError, setSubmitError] = useState<string>("");

	const priceValue = Number(price) || 0;
	const downPaymentValue = Number(downPayment) || 0;
	const downPaymentRange = useMemo(() => {
		if (priceValue <= 0) {
			return { minimum: 0, maximum: 0 };
		}

		const { minimum, maximum } = getDownPayment(priceValue, riskFactor);

		return {
			minimum: Math.ceil(minimum),
			maximum: Math.floor(maximum),
		};
	}, [priceValue, riskFactor]);
	const emiBreakDown = useMemo(() => {
		if (priceValue <= 0 || paymentTerm <= 0) {
			return null;
		}

		if (downPaymentValue < downPaymentRange.minimum || downPaymentValue > downPaymentRange.maximum) {
			return null;
		}

		return getEmiBreakDown(priceValue, downPaymentValue, paymentTerm);
	}, [downPaymentRange.maximum, downPaymentRange.minimum, downPaymentValue, paymentTerm, priceValue]);

	useEffect(() => {
		setDownPayment(String(downPaymentRange.minimum));
	}, [downPaymentRange.maximum, downPaymentRange.minimum, priceValue]);

	function handleIdCardChange(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];

		if (!file) {
			setIdCardPreview("");
			return;
		}

		setSubmitError("");

		const reader = new FileReader();
		reader.onload = () => {
			if (typeof reader.result === "string") {
				setIdCardPreview(reader.result);
			}
		};
		reader.readAsDataURL(file);
	}

	function handleNextStep() {
		const errors: string[] = [];

		if (priceValue <= 0) {
			errors.push("enter the price");
		}

		if (!idCardPreview) {
			errors.push("upload or capture the ID card image");
		}

		if (!riskFactor) {
			errors.push("select a risk factor");
		}

		if (errors.length > 0) {
			setSubmitError(`Please ${errors.join(", ")} before continuing.`);
			return;
		}

		setSubmitError("");
		setStep(2);
	}

	function handleBackStep() {
		setSubmitError("");
		setStep(1);
	}

	function handleReview() {
		const errors: string[] = [];

		if (priceValue <= 0) {
			errors.push("enter the price");
		}

		if (!idCardPreview) {
			errors.push("upload or capture the ID card image");
		}

		if (!riskFactor) {
			errors.push("select a risk factor");
		}

		if (downPaymentValue < downPaymentRange.minimum || downPaymentValue > downPaymentRange.maximum) {
			errors.push(`enter a down payment between ${formatCurrency(downPaymentRange.minimum)} and ${formatCurrency(downPaymentRange.maximum)}`);
		}

		if (!paymentTerm) {
			errors.push("select a payment term");
		}

		if (errors.length > 0) {
			setSubmitError(`Please ${errors.join(", ")} before submitting.`);
			return;
		}

		setSubmitError("");
	}

	return (
		<div className="app-shell">
			<div className="ambient ambient-left" />
			<div className="ambient ambient-right" />

			<main className="calculator-card">
				<section className="form-panel">
					<div className="panel-header">
						<p className="eyebrow">Arif Technologies</p>
						<h1>Phone EMI calculator</h1>
					</div>

					<div className="stepper" aria-label="EMI setup steps">
						<button type="button" className={step === 1 ? "step-chip active" : "step-chip"} onClick={() => setStep(1)}>
							<span>01</span>
							Customer profile
						</button>
						<button
							type="button"
							className={step === 2 ? "step-chip active" : "step-chip"}
							onClick={() => priceValue > 0 && setStep(2)}
							disabled={priceValue <= 0}
						>
							<span>02</span>
							Payment plan
						</button>
					</div>

					{step === 1 ? (
						<div className="step-content">
							<div className="field-group">
								<label htmlFor="price">Price</label>
								<div className="input-wrap">
									<span>BDT</span>
									<input
										id="price"
										type="number"
										min="0"
										placeholder="Enter phone price"
										value={price}
										onChange={(event) => {
											setPrice(event.target.value);
											setSubmitError("");
										}}
									/>
								</div>
							</div>

							<div className="field-group">
								<label htmlFor="idCard">ID Card Capture</label>
								<label className="upload-card" htmlFor="idCard">
									<input id="idCard" type="file" accept="image/*" capture="environment" onChange={handleIdCardChange} />
									{idCardPreview ? (
										<>
											<img className="id-preview" src={idCardPreview} alt="ID card preview" />
											<span>Tap again to replace the selected ID card image.</span>
										</>
									) : (
										<>
											<strong>Capture or upload ID card image</strong>
											<span>Use your device camera or choose an existing photo.</span>
										</>
									)}
								</label>
							</div>

							<div className="field-group">
								<label>Risk Factor</label>
								<div className="choice-grid three-up">
									{riskOptions.map((option) => (
										<label key={option.value} className={riskFactor === option.value ? "choice-card selected" : "choice-card"}>
											<input
												type="radio"
												name="riskFactor"
												value={option.value}
												checked={riskFactor === option.value}
												onChange={(event) => {
													setRiskFactor(event.target.value as RiskFactor);
													setSubmitError("");
												}}
											/>
											<span className="choice-title">{option.label}</span>
											<span className="choice-note">{option.note}</span>
										</label>
									))}
								</div>
							</div>

							<div className="actions">
								{submitError ? <p className="form-error">{submitError}</p> : null}
								<button type="button" className="primary-button" onClick={handleNextStep}>
									Next
								</button>
							</div>
						</div>
					) : (
						<div className="step-content">
							<div className="field-group">
								<label htmlFor="downPayment">Down Payment</label>
								<div className="input-wrap">
									<span>BDT</span>
									<input
										id="downPayment"
										type="number"
										min={downPaymentRange.minimum}
										max={downPaymentRange.maximum}
										step="1"
										placeholder="Enter down payment"
										value={downPayment}
										onChange={(event) => {
											setDownPayment(event.target.value);
											setSubmitError("");
										}}
										onBlur={(event) => {
											const value = Number(event.target.value) || 0;

											if (value < downPaymentRange.minimum) {
												setDownPayment(String(downPaymentRange.minimum));
												return;
											}

											if (value > downPaymentRange.maximum) {
												setDownPayment(String(downPaymentRange.maximum));
												return;
											}

											setDownPayment(String(value));
										}}
									/>
								</div>
								<p className="field-hint">
									Down payment range: {formatCurrency(downPaymentRange.minimum)} to {formatCurrency(downPaymentRange.maximum)}
								</p>
							</div>

							<div className="field-group">
								<label>Payment Term</label>
								<div className="choice-grid three-up">
									{paymentTerms.map((term) => (
										<label key={term.value} className={paymentTerm === term.value ? "choice-card selected" : "choice-card"}>
											<input
												type="radio"
												name="paymentTerm"
												value={term.value}
												checked={paymentTerm === term.value}
												onChange={() => {
													setPaymentTerm(term.value);
													setSubmitError("");
												}}
											/>
											<span className="choice-title">{term.label}</span>
											<span className="choice-note">Equal monthly split</span>
										</label>
									))}
								</div>
							</div>

							{emiBreakDown ? (
								<div className="breakdown-card">
									<div className="breakdown-header">
										<h2>EMI Breakdown</h2>
										<p>Calculated from the selected price, down payment, and payment term.</p>
									</div>
									<div className="breakdown-table-wrap">
										<table className="breakdown-table">
											<tbody>
												<tr>
													<th scope="row">Phone price</th>
													<td>{formatCurrency(emiBreakDown.phonePrice)}</td>
												</tr>
												<tr>
													<th scope="row">Down payment</th>
													<td>{formatCurrency(emiBreakDown.downPayment)}</td>
												</tr>
												<tr>
													<th scope="row">Payment term</th>
													<td>{emiBreakDown.paymentTerm} months</td>
												</tr>
												<tr>
													<th scope="row">Loan amount</th>
													<td>{formatCurrency(emiBreakDown.loanAmount)}</td>
												</tr>
												<tr>
													<th scope="row">Inflation amount</th>
													<td>{formatCurrency(emiBreakDown.inflationAmount)}</td>
												</tr>
												<tr>
													<th scope="row">Extra profit amount</th>
													<td>{formatCurrency(emiBreakDown.extraProfitAmount)}</td>
												</tr>
												<tr>
													<th scope="row">Processing fee</th>
													<td>{formatCurrency(emiBreakDown.processingFee)}</td>
												</tr>
												<tr>
													<th scope="row">Others fee</th>
													<td>{formatCurrency(emiBreakDown.othersFee)}</td>
												</tr>
												<tr className="breakdown-accent-row">
													<th scope="row">Total extra amount</th>
													<td>{formatCurrency(emiBreakDown.totalExtraAmount)}</td>
												</tr>
												<tr>
													<th scope="row">Total loan amount to be paid</th>
													<td>{formatCurrency(emiBreakDown.totalLoanAmountToBePaid)}</td>
												</tr>
												<tr className="breakdown-accent-row">
													<th scope="row">Total phone price to be paid</th>
													<td>{formatCurrency(emiBreakDown.totalPhonePriceToBePaid)}</td>
												</tr>
												<tr className="breakdown-highlight-row">
													<th scope="row">Monthly EMI amount</th>
													<td>{formatCurrency(emiBreakDown.monthlyEmiAmount)}</td>
												</tr>
											</tbody>
										</table>
									</div>
								</div>
							) : null}
						</div>
					)}
				</section>
			</main>
		</div>
	);
}
