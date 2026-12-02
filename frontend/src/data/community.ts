export interface CommunityItem {
  id: string;
  city: string;
  name: string;
  whatsappLink: string;
  description?: string;
}

/**
 * Ordered list of city-wise WhatsApp community groups.
 * Keep items in exact display order.
 */
export const COMMUNITY_GROUPS: CommunityItem[] = [
  {
    id: "mumbai",
    city: "Mumbai",
    name: "Flat & Flatmate Mumbai",
    whatsappLink: "https://chat.whatsapp.com/IxH2ce9sZrbBtL18HElcXz",
    description:
      "Connect with verified flatmates, shared apartments, and rooms across Mumbai.",
  },
  {
    id: "bangalore",
    city: "Bangalore",
    name: "Flat & Flatmate Bangalore",
    whatsappLink: "https://chat.whatsapp.com/H0r4lOEVE61Fa1qN9M4h2j?s=cl&p=a&iam=2",
    description:
      "Connect with verified flatmates, shared apartments, and rooms across Bangalore.",
  },
  {
    id: "chennai",
    city: "Chennai",
    name: "Flat & Flatmate Chennai",
    whatsappLink: "https://chat.whatsapp.com/D4S86zYILwD9t09LzMMPIu?s=cl&p=a&iam=2",
    description:
      "Connect with verified flatmates, shared apartments, and rooms across Chennai.",
  },
  {
    id: "hyderabad",
    city: "Hyderabad",
    name: "Flat & Flatmate Hyderabad",
    whatsappLink: "https://chat.whatsapp.com/HvpCjR3b64HK27i9xzHL1t?s=cl&p=a&iam=2",
    description:
      "Connect with verified flatmates, shared apartments, and rooms across Hyderabad.",
  },
  {
    id: "pune",
    city: "Pune",
    name: "Flat & Flatmate Pune",
    whatsappLink: "https://chat.whatsapp.com/EEFI5zQcQ3MJKz0AvkLqg1?s=cl&p=a&iam=2",
    description:
      "Connect with verified flatmates, shared apartments, and rooms across Pune.",
  },
  {
    id: "indore",
    city: "Indore",
    name: "Flat & Flatmate Indore",
    whatsappLink: "https://chat.whatsapp.com/KQw0PrJuD1IIuAkKR6CVd5?s=cl&p=a&iam=2",
    description:
      "Connect with verified flatmates, shared apartments, and rooms across Indore.",
  },
  {
    id: "delhi",
    city: "Delhi",
    name: "Flat & Flatmate Delhi",
    whatsappLink: "https://chat.whatsapp.com/L9LE2r9Mk0iLgB9FzNp5KD?s=cl&p=a&iam=2",
    description:
      "Connect with verified flatmates, shared apartments, and rooms across Delhi.",
  },
];

export const useCommunityGroups = (): CommunityItem[] => COMMUNITY_GROUPS;
