export type RiskFactor = "low" | "medium" | "high";

export interface DownPaymentRange {
	minimum: number;
	maximum: number;
}

export interface EmiBreakDown {
	phonePrice: number;
	downPayment: number;
	paymentTerm: number;
	loanAmount: number;
	inflationAmount: number;
	extraProfitAmount: number;
	processingFee: number;
	othersFee: number;
	totalLoanAmountToBePaid: number;
	totalPhonePriceToBePaid: number;
	totalExtraAmount: number;
	monthlyEmiAmount: number;
}

export function getDownPayment(price: number, riskFactor: RiskFactor): DownPaymentRange {
	if (riskFactor === "low") {
		return {
			minimum: price * 0.2,
			maximum: price * 0.8,
		};
	}

	if (riskFactor === "medium") {
		return {
			minimum: price * 0.3,
			maximum: price * 0.8,
		};
	}

	if (riskFactor === "high") {
		return {
			minimum: price * 0.45,
			maximum: price * 0.8,
		};
	}

	throw new Error("Risk factor not supported");
}

export function getEmiBreakDown(phonePrice: number, downPayment: number, paymentTerm: number): EmiBreakDown {
	const processingFee = 500;
	const annualInflationRate = 0.1; // 10% annual inflation rate
	const annualExtraProfitMargin = 0.40; // 40% annual extra profit margin
	const emiRoundingUnit = 50;

	const loanAmount = phonePrice - downPayment;

	const inflationAdjustedLoanAmount = Math.ceil(loanAmount * (1 + annualInflationRate * (paymentTerm / 12)));
	const inflationAmount = inflationAdjustedLoanAmount - loanAmount;

	const extraProfitAdjustedLoanAmount = Math.ceil(inflationAdjustedLoanAmount * (1 + annualExtraProfitMargin * (paymentTerm / 12)));
	const extraProfitAmount = extraProfitAdjustedLoanAmount - inflationAdjustedLoanAmount;

	const baseTotalLoanAmountToBePaid = Math.ceil(extraProfitAdjustedLoanAmount + processingFee);
	const monthlyEmiAmount = Math.ceil(baseTotalLoanAmountToBePaid / paymentTerm / emiRoundingUnit) * emiRoundingUnit;
	const othersFee = monthlyEmiAmount * paymentTerm - baseTotalLoanAmountToBePaid;
	const totalLoanAmountToBePaid = baseTotalLoanAmountToBePaid + othersFee;
	const totalPhonePriceToBePaid = downPayment + totalLoanAmountToBePaid;
	const totalExtraAmount = totalPhonePriceToBePaid - phonePrice;

	return {
		phonePrice,
		downPayment,
		paymentTerm,
		loanAmount,
		inflationAmount,
		extraProfitAmount,
		processingFee,
		othersFee,
		totalLoanAmountToBePaid,
		totalPhonePriceToBePaid,
		totalExtraAmount,
		monthlyEmiAmount,
	};
}