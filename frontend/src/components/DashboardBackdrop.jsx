/** Static Tailwind ocean layers. No canvas, animation loop, or full-screen blur. */
export default function DashboardBackdrop() {
  return (
    <div aria-hidden="true" className="dashboard-backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#F8FAFC] dark:bg-[#070B14] lg:left-[264px]">
      <div className="ocean-ambient absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_70%_65%_at_50%_28%,#E0F2FE_0%,rgba(224,242,254,0.35)_46%,transparent_80%)] dark:bg-[radial-gradient(ellipse_70%_65%_at_50%_28%,rgba(3,105,161,0.22)_0%,rgba(7,89,133,0.08)_46%,transparent_80%)]" />
      <div className="ocean-grid absolute inset-0 bg-[linear-gradient(to_right,#CBD5E1_1px,transparent_1px),linear-gradient(to_bottom,#CBD5E1_1px,transparent_1px)] bg-[size:40px_40px] opacity-[0.60] dark:bg-[linear-gradient(to_right,#94A3B8_1px,transparent_1px),linear-gradient(to_bottom,#94A3B8_1px,transparent_1px)] dark:opacity-[0.16] [-webkit-mask-image:radial-gradient(ellipse_85%_65%_at_50%_180px,black_10%,transparent_85%)] [mask-image:radial-gradient(ellipse_85%_65%_at_50%_180px,black_10%,transparent_85%)]" />
    </div>
  );
}
