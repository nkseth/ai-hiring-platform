import Image from 'next/image';
import React from 'react';
import QuoteCarousel from './quote-carousel';

interface AuthLayoutLeftProps {
  children?: React.ReactNode;
}

export function AuthLayoutLeft({ children }: AuthLayoutLeftProps) {
  return (
    <div className='relative hidden h-full flex-col bg-primary dark:bg-primary p-10 lg:flex border-r border-border/50'>
      <div className='relative z-20 flex items-center text-lg font-medium'>
        <Image src={'/logo-dark.svg'} alt="Logo" width={150} height={100} className='mr-2' />
      </div>
      <div className='relative z-20 mt-auto'>
        {children || (

            <QuoteCarousel />

        )}
      </div>
    </div>
  );
}
