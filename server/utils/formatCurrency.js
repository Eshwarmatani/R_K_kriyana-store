export const formatPKR = (amount) => {
  const numeric = Number(amount);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;
  return `Rs. ${Math.round(safeValue).toLocaleString('en-PK')}`;
};
