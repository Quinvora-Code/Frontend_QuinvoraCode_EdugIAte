export const toLocalInput = (isoValue: string | null | undefined): string => {
  if (!isoValue) {
    return '';
  }
  const date = new Date(isoValue);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

export const fromLocalInput = (localValue: string | null | undefined): string => {
  if (!localValue) {
    return '';
  }
  return new Date(localValue).toISOString();
};

export const todayInput = (): string => toLocalInput(new Date().toISOString()).slice(0, 10);

export const plusDaysInput = (days: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toLocalInput(date.toISOString());
};

export const nowInput = (): string => toLocalInput(new Date().toISOString());
