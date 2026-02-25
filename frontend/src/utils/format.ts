export const formatDate = (input: string | null | undefined) => {
  if (!input) {
    return 'N/A';
  }

  return new Date(input).toLocaleDateString();
};

export const formatPercent = (value: number) => `${value.toFixed(1)}%`;
