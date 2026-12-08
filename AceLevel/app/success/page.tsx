import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { GraduationCap, CheckCircle } from 'lucide-react';

export default function SuccessPage() {
  return (
    <div className="min-h-screen ace-auth flex flex-col">
      <header className="ace-public-header border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <Link href="/" className="ace-brand flex items-center gap-2">
            <GraduationCap className="h-8 w-8 text-[#3B82F6]" />
            <span className="text-xl font-semibold text-[#1F2937]">AceLevel</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="ace-auth-card text-center max-w-md w-full">
          <div className="flex justify-center mb-6">
            <div className="rounded-full bg-green-100 p-4">
              <CheckCircle className="h-12 w-12 text-green-600" />
            </div>
          </div>

          <h1 className="text-2xl font-semibold text-[#1F2937] mb-3">
            You are now on Pro!
          </h1>

          <p className="text-gray-600 mb-8">
            Unlimited questions unlocked. Get ready to ace your A-Levels!
          </p>

          <Link href="/dashboard">
            <Button className="bg-[#3B82F6] hover:bg-[#2563EB] text-white px-8">
              Go to dashboard
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
