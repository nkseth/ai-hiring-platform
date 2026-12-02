import React from 'react';

const QUOTES: { text: string; author?: string }[] = [
 
  {
    text: "hireflow.example.com has transformed our recruitment approach. Ashutosh and his team have built something with immense potential.",
    author: 'Suvin Shetty — CEO, Nivus Tech'
  },
  {
    text: "I've never experienced such seamless pre-screen and prioritization. Highly recommend it to any B2B organization.",
    author: 'Sanjana — HR Executive, Vrecroot'
  },
   {
    text: "Since adopting hireflow.example.com, our team's efficiency has skyrocketed. Its smart features and intuitive interface have simplified complex hiring processes, making candidate evaluation a breeze.",
    author: 'Amit Agarwal — Founder @ Spotlyt'
  }
];



export function QuoteCarousel() {
  const [index, setIndex] = React.useState(0);
  const [visible, setVisible] = React.useState(true);

  React.useEffect(() => {
    const transitionMs = 500;
    const intervalMs = 5000;

    const tick = () => {
      // fade out
      setVisible(false);
      // after fade-out, change text then fade in
      setTimeout(() => {
        setIndex((i) => (i + 1) % QUOTES.length);
        setVisible(true);
      }, transitionMs);
    };

    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, []);

  const { text, author } = QUOTES[index];

  return (
    <div className="relative h-20 text-white/95  px-2 mb-2">
      <blockquote
        className={`transition-opacity duration-700 ease-in-out ${visible ? 'opacity-100' : 'opacity-0'}`}
      >
        <p className="text-lg pb-2">&ldquo;{text}&rdquo;</p>
        {author && <footer className="text-sm ">{author}</footer>}
      </blockquote>
    </div>
  );
}

export default QuoteCarousel;