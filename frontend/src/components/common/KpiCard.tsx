interface KpiCardProps {
  label: string;
  value: string;
  subtitle?: string;
  tone?: 'neutral' | 'good' | 'risk';
}

const toneMap: Record<NonNullable<KpiCardProps['tone']>, string> = {
  neutral: 'text-slate-700',
  good: 'text-emerald-700',
  risk: 'text-rose-700',
};

const KpiCard = ({ label, value, subtitle, tone = 'neutral' }: KpiCardProps) => (
  <article className="card">
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
    <p className={`mt-2 text-3xl font-extrabold ${toneMap[tone]}`}>{value}</p>
    {subtitle ? <p className="mt-2 text-sm text-slate-500">{subtitle}</p> : null}
  </article>
);

export default KpiCard;
