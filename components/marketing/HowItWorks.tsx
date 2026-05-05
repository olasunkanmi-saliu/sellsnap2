import styles from "./HowItWorks.module.css";

const STEPS = [
  {
    icon: "📸",
    title: "Upload",
    description: "Add a photo, set your price, and describe your product in seconds.",
  },
  {
    icon: "🔗",
    title: "Share",
    description: "Get a unique payment link and share it anywhere — like WhatsApp or Instagram.",
  },
  {
    icon: "💰",
    title: "Get paid",
    description: "Customers pay instantly via Flutterwave. You get notified immediately.",
  },
];

export function HowItWorks(): React.ReactElement {
  return (
    <section className={styles.section}>
      <h2 className={styles.title}>How it works</h2>
      <div className={styles.grid}>
        {STEPS.map((step, index) => (
          <div key={index} className={styles.step}>
            <div className={styles.icon}>{step.icon}</div>
            <h3 className={styles.stepTitle}>{step.title}</h3>
            <p className={styles.description}>{step.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
