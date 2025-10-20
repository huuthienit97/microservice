import Header from '@/components/layout/Header';
import Hero from '@/components/sections/Hero';
import Features from '@/components/sections/Features';
import Technology from '@/components/sections/Technology';
import Portfolio from '@/components/sections/Portfolio';
import Partners from '@/components/sections/Partners';
import About from '@/components/sections/About';
import Footer from '@/components/layout/Footer';

export default function Home() {
  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <Hero />
        <Features />
        <Technology />
        <Portfolio />
        <About />
        <Partners />
      </main>
      <Footer />
    </div>
  );
}