export interface StatItem {
    id: string;
    value: number;
    suffix: string;
    title: string;
    description: string;
}

export const useStatsData = (): StatItem[] => {
    return [
        {
            id: "experience",
            value: 50,
            suffix: "k",
            title: "Beyond property listings",
            description:
                "Discover more than available spaces. Explore individual requirements from people looking for a room, a flat or someone to share their living space with.",
        },
        {
            id: "projects",
            value: 100,
            suffix: "%",
            title: "More ways to find yoour fit",
            description:
                "From private rooms and entire flats to shared accommodation and flatmate opportunities, explore different living arrangements in one place.",
        },
        {
            id: "cities",
            value: 98,
            suffix: "%",
            title: "Connections that matter",
            description:
                "Discover relevant opportunities, connect directly with the person posting and communicate openly to find an arrangement that works for you.",
        },
    ];
};