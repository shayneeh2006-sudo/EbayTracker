// Entirely fictional examples. No real seller, buyer, tracking, or transaction data.
export const demo = {
  mode: "demo", fetchedAt: "2026-01-10T12:00:00Z", account: "Demo",
  orders: [
    {id:"DEMO-001",item:"Vintage camera lens",owner:"Dad",sale:180,buyerShipping:12,carrier:"USPS",tracking:"",delivery:"Delivered",payout:"Available",credit:159.40,adFee:4.5,labelCost:9.8,itemCost:50,pendingRefund:0,receivedRefund:0,proceeds:145.10,projected:145.10,profit:95.10,notes:"Illustrative example only."},
    {id:"DEMO-002",item:"Mechanical keyboard",owner:"Me",sale:125,buyerShipping:8.5,carrier:"USPS",tracking:"",delivery:"In transit",payout:"On hold",credit:113.8,adFee:4,labelCost:8.5,itemCost:40,pendingRefund:0,receivedRefund:0,proceeds:101.30,projected:101.30,profit:61.30,notes:""},
    {id:"DEMO-003",item:"Collectible trading card set",owner:"Me",sale:96,buyerShipping:4.2,carrier:"eBay Standard Envelope",tracking:"",delivery:"Label created",payout:"On hold",credit:85.30,adFee:2,labelCost:4.2,itemCost:25,pendingRefund:0,receivedRefund:0,proceeds:79.10,projected:79.10,profit:54.10,notes:""},
    {id:"DEMO-004",item:"Retro audio receiver",owner:"Dad",sale:220,buyerShipping:20,carrier:"USPS",tracking:"",delivery:"Delivered",payout:"Paid",credit:202.40,adFee:5.5,labelCost:19,itemCost:85,pendingRefund:0,receivedRefund:0,proceeds:177.90,projected:177.90,profit:92.90,notes:""},
    {id:"DEMO-005",item:"Collector model car",owner:"",sale:68,buyerShipping:6,carrier:"",tracking:"",delivery:"Not shipped",payout:"Unverified",credit:null,adFee:null,labelCost:null,itemCost:null,pendingRefund:null,receivedRefund:null,proceeds:null,projected:null,profit:null,notes:"Awaiting owner and financial details."},
    {id:"DEMO-006",item:"Boxed game console",owner:"Me",sale:145,buyerShipping:11,carrier:"USPS",tracking:"",delivery:"Unverified",payout:"On hold",credit:130,adFee:3.4,labelCost:15,itemCost:null,pendingRefund:5,receivedRefund:0,proceeds:111.6,projected:116.6,profit:null,notes:"Pending label credit."}
  ],
  transactions:[{date:"2026-01-09",type:"Owner payout",amount:40,item:"",details:"Example owner payment",reference:"DEMO-T1",owner:"Dad"}],
  snapshot:{date:"2026-01-09",total:574.35,available:124.35,onHold:450,scheduled:"Monthly"}
};
