"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, Loader2, Sparkles, XCircle, ArrowRight } from "lucide-react";

export default function Home() {
  const [goal, setGoal] = useState("");
  const [context, setContext] = useState("");
  const [tasks, setTasks] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(false);

  // New states for the "Can't Do It" feature
  const [isHolding, setIsHolding] = useState(false);
  const [showWhyPrompt, setShowWhyPrompt] = useState(false);
  const [whyReason, setWhyReason] = useState("");
  const holdTimeout = useRef<NodeJS.Timeout | null>(null);

  const generatePlan = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal, context }),
      });
      const data = await response.json();
      setTasks(data.tasks);
      setCurrentIndex(0);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const recalibratePlan = async () => {
    if (!whyReason.trim()) return;
    
    setLoading(true);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          goal, 
          context,
          currentTask: tasks[currentIndex],
          reason: whyReason 
        }),
      });
      const data = await response.json();
      
      // Replace remaining steps with the newly generated adapted steps
      setTasks(data.tasks);
      setCurrentIndex(0);
      setShowWhyPrompt(false);
      setWhyReason("");
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const nextTask = () => {
    if (currentIndex < tasks.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setTasks([]); 
      setCurrentIndex(0);
    }
  };

  // Hold-to-trigger logic
  const startHold = () => {
    setIsHolding(true);
    holdTimeout.current = setTimeout(() => {
      setIsHolding(false);
      setShowWhyPrompt(true);
    }, 1500); // 1.5 seconds
  };

  const cancelHold = () => {
    setIsHolding(false);
    if (holdTimeout.current) clearTimeout(holdTimeout.current);
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-[#050505] overflow-hidden font-sans selection:bg-white selection:text-black">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900/50 via-black to-black pointer-events-none" />

      <AnimatePresence mode="wait">
        {!tasks || tasks.length === 0 ? (
          // --- INITIAL INPUT SCREEN ---
          <motion.div
            key="input-screen"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="z-10 w-full max-w-md px-6 space-y-8"
          >
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tighter text-white">Define your path.</h1>
              <p className="text-zinc-500 text-sm">Every great achievement begins with a single intent.</p>
            </div>

            <div className="space-y-4">
              <div className="group relative">
                <input
                  type="text"
                  placeholder="What is the ultimate goal?"
                  className="w-full rounded-xl bg-zinc-900/50 p-5 text-white border border-zinc-800 outline-none transition-all focus:border-zinc-400 focus:bg-zinc-900 focus:ring-4 focus:ring-white/5"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                />
              </div>

              <div className="group relative">
                <input
                  type="text"
                  placeholder="Constraints? (e.g. 15 mins, no budget)"
                  className="w-full rounded-xl bg-zinc-900/50 p-5 text-white border border-zinc-800 outline-none transition-all focus:border-zinc-400 focus:bg-zinc-900 focus:ring-4 focus:ring-white/5"
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                />
              </div>

              <button
                onClick={generatePlan}
                disabled={!goal || loading}
                className="group w-full relative overflow-hidden rounded-xl bg-white p-5 font-bold text-black transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-30 disabled:hover:scale-100"
              >
                <div className="flex items-center justify-center gap-2">
                  {loading ? (
                    <Loader2 className="animate-spin" size={20} />
                  ) : (
                    <>
                      <span>Generate Steps</span>
                      <Sparkles size={18} className="transition-transform group-hover:rotate-12" />
                    </>
                  )}
                </div>
              </button>
            </div>
          </motion.div>
        ) : showWhyPrompt ? (
          // --- "WHY CAN'T YOU DO IT?" SCREEN ---
          <motion.div
            key="why-screen"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="z-10 w-full max-w-md px-6 space-y-6"
          >
            <div className="space-y-2 text-center">
              <h2 className="text-3xl font-bold text-white tracking-tight">Why are you stuck?</h2>
              <p className="text-zinc-500 text-sm">We'll adjust the plan based on your limitation.</p>
            </div>

            <div className="space-y-4">
              <textarea
                autoFocus
                rows={3}
                placeholder="e.g. I don't have the tools, I'm too tired, it's raining outside..."
                className="w-full rounded-xl bg-zinc-900/50 p-5 text-white border border-zinc-800 outline-none transition-all focus:border-zinc-400 focus:bg-zinc-900 focus:ring-4 focus:ring-white/5 resize-none"
                value={whyReason}
                onChange={(e) => setWhyReason(e.target.value)}
              />

              <div className="flex gap-3">
                <button
                  onClick={() => setShowWhyPrompt(false)}
                  className="flex-1 rounded-xl bg-zinc-900 p-4 font-bold text-white transition-all hover:bg-zinc-800 active:scale-95"
                >
                  Cancel
                </button>
                <button
                  onClick={recalibratePlan}
                  disabled={!whyReason.trim() || loading}
                  className="flex-[2] rounded-xl bg-white p-4 font-bold text-black transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-30 disabled:hover:scale-100 flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : <>Recalibrate <ArrowRight size={18} /></>}
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          // --- TASK EXECUTION SCREEN ---
          <motion.div
            key="task-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="z-10 flex flex-col items-center justify-center w-full max-w-3xl px-8 text-center"
          >
            {/* Progress Indicator */}
            <div className="fixed top-0 left-0 w-full h-1 bg-zinc-900">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${((currentIndex + 1) / tasks.length) * 100}%` }}
                className="h-full bg-white shadow-[0_0_15px_rgba(255,255,255,0.5)] transition-all duration-300"
              />
            </div>

            <p className="mb-12 text-xs font-black tracking-[0.3em] text-zinc-500 uppercase">
              Phase {currentIndex + 1} of {tasks.length}
            </p>

            <AnimatePresence mode="wait">
              <motion.h2
                key={currentIndex}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="text-4xl md:text-7xl font-bold mb-20 leading-[1.1] text-white tracking-tight"
              >
                {tasks[currentIndex]}
              </motion.h2>
            </AnimatePresence>

            <div className="flex flex-col items-center gap-6">
              <button
                onClick={nextTask}
                className="group relative flex items-center justify-center gap-3 rounded-full bg-white px-16 py-8 text-2xl font-black text-black transition-all hover:scale-110 hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] active:scale-90"
              >
                <span>{currentIndex === tasks.length - 1 ? "FINISH" : "DONE"}</span>
                <ChevronRight size={28} className="transition-transform group-hover:translate-x-1" />
              </button>

              {/* Hold to Skip / Can't Do It Button */}
              <div className="relative">
                <button
                  onPointerDown={startHold}
                  onPointerUp={cancelHold}
                  onPointerLeave={cancelHold}
                  className="group flex items-center gap-2 text-zinc-500 hover:text-zinc-300 transition-colors py-2 px-4 select-none"
                >
                  <XCircle size={18} />
                  <span className="text-sm font-medium tracking-wide uppercase">Hold to skip</span>
                </button>
                
                {/* Hold Progress Bar Overlay */}
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 w-full max-w-[80%] bg-zinc-800 overflow-hidden rounded-full pointer-events-none">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: isHolding ? 1 : 0 }}
                    transition={{ duration: isHolding ? 1.5 : 0.2, ease: "linear" }}
                    className="h-full w-full bg-red-500 origin-left"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}