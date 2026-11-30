"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import AddExpenseModal from "./AddExpenseModal";

interface AddExpenseButtonProps {
  stationId: string;
  userId: string;
}

export default function AddExpenseButton({ stationId, userId }: AddExpenseButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all font-bold text-sm shadow-md shadow-blue-500/20 active:scale-95"
      >
        <Plus className="h-4 w-4" />
        Nouvelle Dépense
      </button>

      <AddExpenseModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        stationId={stationId}
        userId={userId}
      />
    </>
  );
}
