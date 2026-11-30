"use client";

import { useState } from "react";
import { PlusCircle } from "lucide-react";
import AddDeliveryModal from "./AddDeliveryModal";

interface AddDeliveryButtonProps {
  stationId: string;
  userId: string;
  tanks: any[];
  suppliers: any[];
}

export default function AddDeliveryButton({ stationId, userId, tanks, suppliers }: AddDeliveryButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center px-4 py-2 bg-brand-orange text-white text-sm font-bold rounded-xl hover:bg-brand-orange/90 transition-all shadow-md shadow-brand-orange/20 active:scale-95"
      >
        <PlusCircle className="h-4 w-4 mr-2" />
        Nouvelle Livraison
      </button>

      <AddDeliveryModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        stationId={stationId}
        userId={userId}
        tanks={tanks}
        suppliers={suppliers}
      />
    </>
  );
}
