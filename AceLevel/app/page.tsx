import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GraduationCap, Check } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen ace-home">
      {/* Header */}
      <header className="ace-public-header border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="ace-brand flex items-center gap-2">
            <GraduationCap className="h-8 w-8 text-[#3B82F6]" />
            <span className="text-xl font-semibold text-[#1F2937]">AceLevel</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-medium text-[#1F2937] hover:text-[#3B82F6] transition-colors">
              Log in
            </Link>
            <Link href="/signup">
              <Button className="bg-[#3B82F6] hover:bg-[#2563EB] text-white">
                Sign up
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-6xl mx-auto px-4 py-16 md:py-24">
        <div className="ace-hero text-center max-w-4xl mx-auto">
          <p className="ace-eyebrow">A-Level revision · OCR, AQA &amp; Edexcel</p>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-[#1F2937] leading-tight mb-6">
            Your personal A-Level tutor, available 24/7
          </h1>
          <p className="text-lg md:text-xl text-gray-600 mb-10 max-w-2xl mx-auto">
            Spec-aligned answers and mark scheme feedback for OCR, AQA and Edexcel
          </p>
          <Link href="/signup">
            <Button size="lg" className="bg-[#3B82F6] hover:bg-[#2563EB] text-white text-lg px-8 py-6 rounded-lg">
              Get started free
            </Button>
          </Link>
        </div>

        {/* Pricing Cards */}
        <div className="mt-20 md:mt-24">
          <h2 className="text-center text-2xl md:text-3xl font-semibold text-[#1F2937] mb-12">
            Simple, transparent pricing
          </h2>
          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Free Plan */}
            <Card className="ace-plan border border-gray-200 rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle className="text-xl font-semibold">Free</CardTitle>
                <p className="text-3xl font-bold text-[#1F2937]">
                  £0<span className="text-base font-normal text-gray-500">/month</span>
                </p>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 mb-6">
                  <li className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-[#3B82F6]" />
                    <span className="text-gray-600">5 questions per day</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-[#3B82F6]" />
                    <span className="text-gray-600">All exam boards supported</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-[#3B82F6]" />
                    <span className="text-gray-600">Mark scheme feedback</span>
                  </li>
                </ul>
                <Link href="/signup" className="block">
                  <Button variant="outline" className="w-full border-gray-200 hover:bg-gray-50">
                    Get started
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Pro Plan */}
            <Card className="ace-plan ace-plan-pro border-2 border-[#3B82F6] rounded-xl shadow-sm relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <span className="bg-[#3B82F6] text-white text-xs font-semibold px-3 py-1 rounded-full">
                  RECOMMENDED
                </span>
              </div>
              <CardHeader>
                <CardTitle className="text-xl font-semibold">Pro</CardTitle>
                <p className="text-3xl font-bold text-[#1F2937]">
                  £7.99<span className="text-base font-normal text-gray-500">/month</span>
                </p>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 mb-6">
                  <li className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-[#3B82F6]" />
                    <span className="text-gray-600">Unlimited questions</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-[#3B82F6]" />
                    <span className="text-gray-600">All exam boards supported</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-[#3B82F6]" />
                    <span className="text-gray-600">Mark scheme feedback</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-[#3B82F6]" />
                    <span className="text-gray-600">Priority support</span>
                  </li>
                </ul>
                <Link href="/signup" className="block">
                  <Button className="w-full bg-[#3B82F6] hover:bg-[#2563EB]">
                    Get started
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="ace-public-footer border-t border-gray-100 py-8 mt-12">
        <div className="max-w-6xl mx-auto px-4 text-center text-sm text-gray-500">
          <p>AceLevel - Helping students achieve their best</p>
        </div>
      </footer>
    </div>
  );
}
