// The collection. Every number here is invented for the demo.
export type Room = { x: number; y: number; w: number; h: number; label: string; kind?: "open" | "water" | "core" };
export type Villa = {
  key: string;
  n: string;
  name: string;
  img: string;
  line: string;
  story: string;
  specs: [string, string][];
  plan: { title: string; rooms: Room[]; trees?: [number, number, number][] };
};

export const VILLAS: Villa[] = [
  {
    key: "banyan",
    n: "N°1",
    name: "The Banyan",
    img: "villa-banyan",
    line: "4 BHK, two storeys, reflecting pool",
    story:
      "Built around a banyan that was here before the road. The double-height living room steps down to a reflecting pool, so the tree is seen twice from every sofa.",
    specs: [["Bedrooms", "4"], ["Storeys", "2"], ["Plot", "600 sq yd"], ["Built-up", "5,200 sq ft"], ["Homes", "16 of 40"], ["From", "₹9.8 Cr"]],
    plan: {
      title: "Ground floor",
      rooms: [
        { x: 20, y: 20, w: 120, h: 40, label: "Porch", kind: "open" },
        { x: 140, y: 20, w: 80, h: 40, label: "Foyer" },
        { x: 220, y: 20, w: 60, h: 40, label: "Stair", kind: "core" },
        { x: 280, y: 20, w: 100, h: 40, label: "Utility" },
        { x: 20, y: 60, w: 120, h: 90, label: "Guest bed" },
        { x: 20, y: 150, w: 60, h: 50, label: "Bath" },
        { x: 80, y: 150, w: 60, h: 50, label: "Powder" },
        { x: 140, y: 60, w: 140, h: 140, label: "Living\ndouble height" },
        { x: 280, y: 60, w: 100, h: 80, label: "Dining" },
        { x: 280, y: 140, w: 100, h: 60, label: "Kitchen" },
        { x: 20, y: 214, w: 360, h: 66, label: "Reflecting pool", kind: "water" },
      ],
      trees: [[62, 252, 26]],
    },
  },
  {
    key: "neem",
    n: "N°2",
    name: "The Neem",
    img: "villa-neem",
    line: "3 BHK, single storey, central courtyard",
    story:
      "Everything on one level, wrapped around a courtyard open to the sky. A neem stands in the middle; every room has a door onto it and a window away from it.",
    specs: [["Bedrooms", "3"], ["Storeys", "1"], ["Plot", "500 sq yd"], ["Built-up", "3,900 sq ft"], ["Homes", "14 of 40"], ["From", "₹7.2 Cr"]],
    plan: {
      title: "Ground floor",
      rooms: [
        { x: 20, y: 20, w: 130, h: 80, label: "Bedroom 1" },
        { x: 150, y: 20, w: 100, h: 80, label: "Bedroom 2" },
        { x: 250, y: 20, w: 130, h: 80, label: "Main bedroom" },
        { x: 20, y: 100, w: 130, h: 100, label: "Living" },
        { x: 150, y: 100, w: 100, h: 100, label: "Courtyard", kind: "open" },
        { x: 250, y: 100, w: 130, h: 100, label: "Dining" },
        { x: 20, y: 200, w: 130, h: 80, label: "Family" },
        { x: 150, y: 200, w: 100, h: 80, label: "Foyer" },
        { x: 250, y: 200, w: 130, h: 80, label: "Kitchen" },
      ],
      trees: [[200, 150, 24]],
    },
  },
  {
    key: "peepal",
    n: "N°3",
    name: "The Peepal",
    img: "villa-peepal",
    line: "5 BHK, three storeys, rooftop terrace",
    story:
      "The tallest of the three, with a lift and a stair in a stone core. The top floor is a single room and a terrace that looks west over the lake at sunset.",
    specs: [["Bedrooms", "5"], ["Storeys", "3"], ["Plot", "750 sq yd"], ["Built-up", "7,400 sq ft"], ["Homes", "10 of 40"], ["From", "₹13.5 Cr"]],
    plan: {
      title: "Ground floor",
      rooms: [
        { x: 20, y: 20, w: 160, h: 140, label: "Living" },
        { x: 180, y: 20, w: 110, h: 100, label: "Dining" },
        { x: 290, y: 20, w: 90, h: 100, label: "Kitchen" },
        { x: 180, y: 120, w: 110, h: 60, label: "Lift + stair", kind: "core" },
        { x: 290, y: 120, w: 90, h: 100, label: "Guest bed" },
        { x: 180, y: 180, w: 110, h: 40, label: "Study" },
        { x: 20, y: 160, w: 160, h: 60, label: "Foyer" },
        { x: 20, y: 232, w: 360, h: 48, label: "Lawn", kind: "open" },
      ],
      trees: [[340, 256, 18]],
    },
  },
];
