import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface PasswordStrengthMeterProps {
  password: string;
  isFocused: boolean;
}

export function PasswordStrengthMeter({ password, isFocused }: PasswordStrengthMeterProps) {
  const passwordCriteria = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "One uppercase letter (A-Z)", met: /[A-Z]/.test(password) },
    { label: "One lowercase letter (a-z)", met: /[a-z]/.test(password) },
    { label: "One numeric digit (0-9)", met: /[0-9]/.test(password) },
    { label: "One special character", met: /[^A-Za-z0-9]/.test(password) }
  ];
  const passwordScore = passwordCriteria.filter(c => c.met).length;

  const getStrengthDetails = (score: number) => {
    if (score === 0) return { label: "", color: "", barColor: "" };
    if (score <= 1) return { label: "Weak 🔴", color: "text-red-500", barColor: "bg-red-500" };
    if (score === 2) return { label: "Fair 🟠", color: "text-orange-500", barColor: "bg-orange-500" };
    if (score === 3) return { label: "Good 🟡", color: "text-yellow-500", barColor: "bg-yellow-500" };
    if (score === 4) return { label: "Strong 🟢", color: "text-emerald-400", barColor: "bg-emerald-400" };
    return { label: "Very Strong 🔥", color: "text-emerald-500", barColor: "bg-emerald-500" };
  };
  const strengthDetails = getStrengthDetails(passwordScore);

  return (
    <AnimatePresence>
      {(isFocused || password.length > 0) && (
        <motion.div
          initial={{ opacity: 0, height: 0, marginTop: 0 }}
          animate={{ opacity: 1, height: "auto", marginTop: 8 }}
          exit={{ opacity: 0, height: 0, marginTop: 0 }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
          className="overflow-hidden"
        >
          <div className="p-4 bg-gray-50/50 dark:bg-gray-800/40 backdrop-blur-sm border border-gray-155/30 dark:border-gray-700/50 rounded-2xl space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-500 dark:text-gray-400 font-medium">Password Strength</span>
              {password.length > 0 ? (
                <span className={`font-bold transition-colors ${strengthDetails.color}`}>
                  {strengthDetails.label}
                </span>
              ) : (
                <span className="text-gray-400 dark:text-gray-500">Requires 5 rules</span>
              )}
            </div>

            {/* 5-segment progress bar */}
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((index) => (
                <div
                  key={index}
                  className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                    index <= passwordScore 
                      ? strengthDetails.barColor 
                      : "bg-gray-200 dark:bg-gray-700"
                  }`}
                />
              ))}
            </div>

            {/* Checklist */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 pt-2.5 border-t border-gray-200/50 dark:border-gray-700/50">
              {passwordCriteria.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs">
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center transition-all ${
                    item.met 
                      ? "bg-green-500/10 text-green-500 dark:bg-green-500/20" 
                      : "bg-gray-100 text-gray-400 dark:bg-gray-700/50 dark:text-gray-500"
                  }`}>
                    <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className={`transition-all ${
                    item.met 
                      ? "text-green-600 dark:text-green-400 font-medium" 
                      : "text-gray-500 dark:text-gray-400"
                  }`}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Helper to check if a password meets criteria
export const isPasswordStrong = (password: string) => {
  const criteria = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password)
  ];
  return criteria.every(c => c === true);
};
