"use client";

import { useAssets } from "./assets";

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  avatar: string;
  content: string;
  rating: number;
}

export const useTestimonials = (): TestimonialItem[] => {
  const assets = useAssets();

  return [
    // {
    //   id: "1",
    //   name: "Kabir Malhotra",
    //   role: "Marketing Lead",
    //   avatar: assets.avatar1,
    //   content:
    //     "Most platforms just show empty rooms, but Flat & Flatmate helped me find people I actually enjoy hanging out with after work. Hands down the smoothest flat-hunting experience I've ever had.",
    //   rating: 5,
    // },
    {
      id: "2",
      name: "Ananya Sharma",
      role: "MBA Student",
      avatar: assets.avatar1,
      content:
        "Finding a safe, comfortable room near my college felt overwhelming. The lifestyle filters helped me find a flatmate who is also a student and loves keeping the place neat. It truly feels like my own home.",
      rating: 5,
    },
    {
      id: "3",
      name: "Aarav Kulkarni",
      role: "Product Designer",
      avatar: assets.avatar2,
      content:
        "Moving to a new city for a job was stressful until I found Flat & Flatmate. Within three days, I connected with two verified flatmates who actually share my daily routine and lifestyle!",
      rating: 5,
    },
    {
      id: "4",
      name: "Rohan Deshmukh",
      role: "Financial Analyst",
      avatar: assets.avatar3,
      content:
        "My old flatmate relocated, and I needed someone reliable to share my 2BHK before month-end. I posted my spare room in minutes and found a great flatmate in less than a week.",
      rating: 5,
    },
    {
      id: "5",
      name: "Sneha Nair",
      role: "Software Engineer",
      avatar: assets.avatar4,
      content:
        "I loved how clean and transparent the listings are. Seeing verified profiles and habits upfront saved me from awkward flat visits. Moved into a sunny apartment with an amazing flatmate last month!",
      rating: 5,
    },
  ];
};
