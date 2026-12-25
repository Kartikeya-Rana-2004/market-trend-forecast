import { Futures } from "./Futures";
import { Header } from "./Header";
import { Models, Table } from "./Models";
import { Play } from "./Play";
import { PORTFOLIO, REPO } from "./ui/kit";
import { Leak, Luck, Method, Why } from "./Why";
import "./page.css";

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Futures />
        <Play />
        <Models />
        <Table />
        <Why />
        <Luck />
        <Leak />
        <Method />
      </main>
      <footer className="end">
        <div className="wrap">
          <p className="m-0 max-w-[24ch] text-[clamp(1.5rem,3vw,2.4rem)] leading-[1.1] font-semibold tracking-[-0.03em]">Built by Kartikeya Rana, Applied Data Science, Penn State.</p>
          <nav aria-label="Links" className="mt-8"><a className="link" href={PORTFOLIO}>All my projects</a><a className="link" href={REPO}>Code on GitHub</a><a className="link" href="https://linkedin.com/in/kartikeyarana2004">LinkedIn</a><a className="link" href="mailto:kartikeyarana2004@gmail.com">Email</a></nav>
        </div>
      </footer>
    </>
  );
}
