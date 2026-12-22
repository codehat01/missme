import { ice, missme, plant, type Theme } from "../src/index.js";

const DAY = 86_400_000;
const invoices: { who: string; amount: string; days: number; dark: boolean; theme?: Theme }[] = [
  { who: "Lakshmi Bakery", amount: "₹18,400", days: 0, dark: false },
  { who: "Kovai Steel Works", amount: "₹2,36,000", days: 9, dark: false },
  { who: "Marina Travels", amount: "₹54,750", days: 40, dark: true },
  { who: "Old Town Printers", amount: "₹91,200", days: 95, dark: false },
  { who: "Nila Textiles", amount: "₹1,12,500", days: 50, dark: true, theme: ice },
  { who: "Harbour Seafoods", amount: "₹67,300", days: 95, dark: false, theme: ice },
  { who: "Green Leaf Organics", amount: "₹42,900", days: 32, dark: false, theme: plant },
  { who: "Hilltop Nursery", amount: "₹1,08,000", days: 95, dark: true, theme: plant }
];
const main = document.getElementById("cards")!;
const slider = document.getElementById("days") as HTMLInputElement;
const out = document.getElementById("out")!;
let shift = 0;

const cards = invoices.map(invoice => {
  const card = document.createElement("article");
  card.className = invoice.dark ? "card dark" : "card";
  card.innerHTML = `<h2>${invoice.who}</h2><div class="amount">${invoice.amount}</div><div>Payment pending</div><div class="foot"><strong></strong><button type="button">Send reminder</button></div>`;
  main.append(card);
  const age = card.querySelector("strong")!;
  const button = card.querySelector("button")!;
  let days = invoice.days;
  const show = () => {
    const total = Math.max(0, days + shift);
    age.textContent = total ? `Untouched for ${total} day${total === 1 ? "" : "s"}` : "Checked today";
  };
  const since = () => Date.now() - (days + shift) * DAY;
  const touched = () => {
    days = -shift;
    show();
    dusty.update({ since: since() });
  };
  const dusty = missme(card, { since: since(), onClean: touched, theme: invoice.theme });
  button.addEventListener("click", () => {
    button.textContent = "Reminder sent";
    setTimeout(() => { button.textContent = "Send reminder"; }, 1500);
  });
  show();
  return () => {
    show();
    dusty.update({ since: since() });
  };
});

slider.addEventListener("input", () => {
  shift = Number(slider.value);
  out.textContent = `${shift} day${shift === 1 ? "" : "s"} later`;
  cards.forEach(refresh => refresh());
});
