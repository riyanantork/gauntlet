export const escrowAbi = [
 {
  "type": "constructor",
  "inputs": [
   {
    "name": "usdc_",
    "type": "address",
    "internalType": "address"
   },
   {
    "name": "owner_",
    "type": "address",
    "internalType": "address"
   }
  ],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "JUDGING_GRACE",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "MAX_ACTIVE_ENTRIES",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "MAX_DURATION",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "MAX_ENTRY_BYTES",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "MAX_FEE_BPS",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "MAX_METADATA_BYTES",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "MAX_PAGE_SIZE",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "MAX_PLACES",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "MAX_SCORE",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "uint16",
    "internalType": "uint16"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "MIN_DURATION",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "MIN_PRIZE",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "acceptOwnership",
  "inputs": [],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "bountyCount",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "cancelBounty",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "claim",
  "inputs": [],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "createBounty",
  "inputs": [
   {
    "name": "metadata",
    "type": "string",
    "internalType": "string"
   },
   {
    "name": "prize",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "payoutBps",
    "type": "uint16[]",
    "internalType": "uint16[]"
   },
   {
    "name": "deadline",
    "type": "uint64",
    "internalType": "uint64"
   }
  ],
  "outputs": [
   {
    "name": "id",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "disqualifyEntry",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "entryId",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "entryIdOf",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "maker",
    "type": "address",
    "internalType": "address"
   }
  ],
  "outputs": [
   {
    "name": "",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "feeBps",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "uint16",
    "internalType": "uint16"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "finalize",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "rankedEntryIds",
    "type": "uint256[]",
    "internalType": "uint256[]"
   }
  ],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "getActiveEntryIds",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "outputs": [
   {
    "name": "",
    "type": "uint256[]",
    "internalType": "uint256[]"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "getBounties",
  "inputs": [
   {
    "name": "fromId",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "limit",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "outputs": [
   {
    "name": "result",
    "type": "tuple[]",
    "internalType": "struct GauntletEscrow.Bounty[]",
    "components": [
     {
      "name": "host",
      "type": "address",
      "internalType": "address"
     },
     {
      "name": "deadline",
      "type": "uint64",
      "internalType": "uint64"
     },
     {
      "name": "createdBlock",
      "type": "uint64",
      "internalType": "uint64"
     },
     {
      "name": "settledBlock",
      "type": "uint64",
      "internalType": "uint64"
     },
     {
      "name": "prize",
      "type": "uint256",
      "internalType": "uint256"
     },
     {
      "name": "fee",
      "type": "uint256",
      "internalType": "uint256"
     },
     {
      "name": "places",
      "type": "uint8",
      "internalType": "uint8"
     },
     {
      "name": "status",
      "type": "uint8",
      "internalType": "enum GauntletEscrow.Status"
     },
     {
      "name": "entryCount",
      "type": "uint32",
      "internalType": "uint32"
     },
     {
      "name": "activeEntryCount",
      "type": "uint32",
      "internalType": "uint32"
     },
     {
      "name": "metadata",
      "type": "string",
      "internalType": "string"
     },
     {
      "name": "payoutBps",
      "type": "uint16[]",
      "internalType": "uint16[]"
     }
    ]
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "getBounty",
  "inputs": [
   {
    "name": "id",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "outputs": [
   {
    "name": "",
    "type": "tuple",
    "internalType": "struct GauntletEscrow.Bounty",
    "components": [
     {
      "name": "host",
      "type": "address",
      "internalType": "address"
     },
     {
      "name": "deadline",
      "type": "uint64",
      "internalType": "uint64"
     },
     {
      "name": "createdBlock",
      "type": "uint64",
      "internalType": "uint64"
     },
     {
      "name": "settledBlock",
      "type": "uint64",
      "internalType": "uint64"
     },
     {
      "name": "prize",
      "type": "uint256",
      "internalType": "uint256"
     },
     {
      "name": "fee",
      "type": "uint256",
      "internalType": "uint256"
     },
     {
      "name": "places",
      "type": "uint8",
      "internalType": "uint8"
     },
     {
      "name": "status",
      "type": "uint8",
      "internalType": "enum GauntletEscrow.Status"
     },
     {
      "name": "entryCount",
      "type": "uint32",
      "internalType": "uint32"
     },
     {
      "name": "activeEntryCount",
      "type": "uint32",
      "internalType": "uint32"
     },
     {
      "name": "metadata",
      "type": "string",
      "internalType": "string"
     },
     {
      "name": "payoutBps",
      "type": "uint16[]",
      "internalType": "uint16[]"
     }
    ]
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "getEntries",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "outputs": [
   {
    "name": "result",
    "type": "tuple[]",
    "internalType": "struct GauntletEscrow.Entry[]",
    "components": [
     {
      "name": "maker",
      "type": "address",
      "internalType": "address"
     },
     {
      "name": "submittedAt",
      "type": "uint64",
      "internalType": "uint64"
     },
     {
      "name": "score",
      "type": "uint16",
      "internalType": "uint16"
     },
     {
      "name": "scored",
      "type": "bool",
      "internalType": "bool"
     },
     {
      "name": "disqualified",
      "type": "bool",
      "internalType": "bool"
     },
     {
      "name": "content",
      "type": "string",
      "internalType": "string"
     }
    ]
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "getEntriesPage",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "fromId",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "limit",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "outputs": [
   {
    "name": "page",
    "type": "tuple[]",
    "internalType": "struct GauntletEscrow.Entry[]",
    "components": [
     {
      "name": "maker",
      "type": "address",
      "internalType": "address"
     },
     {
      "name": "submittedAt",
      "type": "uint64",
      "internalType": "uint64"
     },
     {
      "name": "score",
      "type": "uint16",
      "internalType": "uint16"
     },
     {
      "name": "scored",
      "type": "bool",
      "internalType": "bool"
     },
     {
      "name": "disqualified",
      "type": "bool",
      "internalType": "bool"
     },
     {
      "name": "content",
      "type": "string",
      "internalType": "string"
     }
    ]
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "getEntry",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "entryId",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "outputs": [
   {
    "name": "",
    "type": "tuple",
    "internalType": "struct GauntletEscrow.Entry",
    "components": [
     {
      "name": "maker",
      "type": "address",
      "internalType": "address"
     },
     {
      "name": "submittedAt",
      "type": "uint64",
      "internalType": "uint64"
     },
     {
      "name": "score",
      "type": "uint16",
      "internalType": "uint16"
     },
     {
      "name": "scored",
      "type": "bool",
      "internalType": "bool"
     },
     {
      "name": "disqualified",
      "type": "bool",
      "internalType": "bool"
     },
     {
      "name": "content",
      "type": "string",
      "internalType": "string"
     }
    ]
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "getPayouts",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "outputs": [
   {
    "name": "",
    "type": "tuple[]",
    "internalType": "struct GauntletEscrow.Payout[]",
    "components": [
     {
      "name": "entryId",
      "type": "uint256",
      "internalType": "uint256"
     },
     {
      "name": "maker",
      "type": "address",
      "internalType": "address"
     },
     {
      "name": "amount",
      "type": "uint256",
      "internalType": "uint256"
     }
    ]
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "owner",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "address",
    "internalType": "address"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "pause",
  "inputs": [],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "paused",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "bool",
    "internalType": "bool"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "pendingOwner",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "address",
    "internalType": "address"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "pendingWithdrawals",
  "inputs": [
   {
    "name": "",
    "type": "address",
    "internalType": "address"
   }
  ],
  "outputs": [
   {
    "name": "",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "renounceOwnership",
  "inputs": [],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "scoreEntries",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "entryIds",
    "type": "uint256[]",
    "internalType": "uint256[]"
   },
   {
    "name": "scores",
    "type": "uint16[]",
    "internalType": "uint16[]"
   }
  ],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "scoreEntry",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "entryId",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "score",
    "type": "uint16",
    "internalType": "uint16"
   }
  ],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "setFee",
  "inputs": [
   {
    "name": "bps",
    "type": "uint16",
    "internalType": "uint16"
   },
   {
    "name": "treasury_",
    "type": "address",
    "internalType": "address"
   }
  ],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "settleExpired",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "submitEntry",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "content",
    "type": "string",
    "internalType": "string"
   }
  ],
  "outputs": [
   {
    "name": "entryId",
    "type": "uint256",
    "internalType": "uint256"
   }
  ],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "transferOwnership",
  "inputs": [
   {
    "name": "newOwner",
    "type": "address",
    "internalType": "address"
   }
  ],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "treasury",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "address",
    "internalType": "address"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "function",
  "name": "unpause",
  "inputs": [],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "updateEntry",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "content",
    "type": "string",
    "internalType": "string"
   }
  ],
  "outputs": [],
  "stateMutability": "nonpayable"
 },
 {
  "type": "function",
  "name": "usdc",
  "inputs": [],
  "outputs": [
   {
    "name": "",
    "type": "address",
    "internalType": "contract IERC20"
   }
  ],
  "stateMutability": "view"
 },
 {
  "type": "event",
  "name": "BountyCancelled",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "indexed": true,
    "internalType": "uint256"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "BountyCreated",
  "inputs": [
   {
    "name": "id",
    "type": "uint256",
    "indexed": true,
    "internalType": "uint256"
   },
   {
    "name": "host",
    "type": "address",
    "indexed": true,
    "internalType": "address"
   },
   {
    "name": "prize",
    "type": "uint256",
    "indexed": false,
    "internalType": "uint256"
   },
   {
    "name": "fee",
    "type": "uint256",
    "indexed": false,
    "internalType": "uint256"
   },
   {
    "name": "places",
    "type": "uint8",
    "indexed": false,
    "internalType": "uint8"
   },
   {
    "name": "deadline",
    "type": "uint64",
    "indexed": false,
    "internalType": "uint64"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "BountyFinalized",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "indexed": true,
    "internalType": "uint256"
   },
   {
    "name": "totalPaid",
    "type": "uint256",
    "indexed": false,
    "internalType": "uint256"
   },
   {
    "name": "refundedToHost",
    "type": "uint256",
    "indexed": false,
    "internalType": "uint256"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "Claimed",
  "inputs": [
   {
    "name": "recipient",
    "type": "address",
    "indexed": true,
    "internalType": "address"
   },
   {
    "name": "amount",
    "type": "uint256",
    "indexed": false,
    "internalType": "uint256"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "EntryDisqualified",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "indexed": true,
    "internalType": "uint256"
   },
   {
    "name": "entryId",
    "type": "uint256",
    "indexed": false,
    "internalType": "uint256"
   },
   {
    "name": "maker",
    "type": "address",
    "indexed": true,
    "internalType": "address"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "EntryScored",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "indexed": true,
    "internalType": "uint256"
   },
   {
    "name": "entryId",
    "type": "uint256",
    "indexed": false,
    "internalType": "uint256"
   },
   {
    "name": "score",
    "type": "uint16",
    "indexed": false,
    "internalType": "uint16"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "EntrySubmitted",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "indexed": true,
    "internalType": "uint256"
   },
   {
    "name": "entryId",
    "type": "uint256",
    "indexed": false,
    "internalType": "uint256"
   },
   {
    "name": "maker",
    "type": "address",
    "indexed": true,
    "internalType": "address"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "EntryUpdated",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "indexed": true,
    "internalType": "uint256"
   },
   {
    "name": "entryId",
    "type": "uint256",
    "indexed": false,
    "internalType": "uint256"
   },
   {
    "name": "maker",
    "type": "address",
    "indexed": true,
    "internalType": "address"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "FeeUpdated",
  "inputs": [
   {
    "name": "bps",
    "type": "uint16",
    "indexed": false,
    "internalType": "uint16"
   },
   {
    "name": "treasury",
    "type": "address",
    "indexed": false,
    "internalType": "address"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "OwnershipTransferStarted",
  "inputs": [
   {
    "name": "previousOwner",
    "type": "address",
    "indexed": true,
    "internalType": "address"
   },
   {
    "name": "newOwner",
    "type": "address",
    "indexed": true,
    "internalType": "address"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "OwnershipTransferred",
  "inputs": [
   {
    "name": "previousOwner",
    "type": "address",
    "indexed": true,
    "internalType": "address"
   },
   {
    "name": "newOwner",
    "type": "address",
    "indexed": true,
    "internalType": "address"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "Paused",
  "inputs": [
   {
    "name": "account",
    "type": "address",
    "indexed": false,
    "internalType": "address"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "PayoutDeferred",
  "inputs": [
   {
    "name": "recipient",
    "type": "address",
    "indexed": true,
    "internalType": "address"
   },
   {
    "name": "amount",
    "type": "uint256",
    "indexed": false,
    "internalType": "uint256"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "PrizePaid",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "indexed": true,
    "internalType": "uint256"
   },
   {
    "name": "rank",
    "type": "uint256",
    "indexed": false,
    "internalType": "uint256"
   },
   {
    "name": "maker",
    "type": "address",
    "indexed": true,
    "internalType": "address"
   },
   {
    "name": "entryId",
    "type": "uint256",
    "indexed": false,
    "internalType": "uint256"
   },
   {
    "name": "amount",
    "type": "uint256",
    "indexed": false,
    "internalType": "uint256"
   }
  ],
  "anonymous": false
 },
 {
  "type": "event",
  "name": "Unpaused",
  "inputs": [
   {
    "name": "account",
    "type": "address",
    "indexed": false,
    "internalType": "address"
   }
  ],
  "anonymous": false
 },
 {
  "type": "error",
  "name": "AlreadyEntered",
  "inputs": []
 },
 {
  "type": "error",
  "name": "BlockNumberOverflow",
  "inputs": []
 },
 {
  "type": "error",
  "name": "BountyNotOpen",
  "inputs": []
 },
 {
  "type": "error",
  "name": "DeadlineNotReached",
  "inputs": []
 },
 {
  "type": "error",
  "name": "DeadlinePassed",
  "inputs": []
 },
 {
  "type": "error",
  "name": "DuplicateWinner",
  "inputs": []
 },
 {
  "type": "error",
  "name": "EnforcedPause",
  "inputs": []
 },
 {
  "type": "error",
  "name": "EntryIsDisqualified",
  "inputs": []
 },
 {
  "type": "error",
  "name": "EntryLimitReached",
  "inputs": []
 },
 {
  "type": "error",
  "name": "ExpectedPause",
  "inputs": []
 },
 {
  "type": "error",
  "name": "GraceNotElapsed",
  "inputs": []
 },
 {
  "type": "error",
  "name": "HasEntries",
  "inputs": []
 },
 {
  "type": "error",
  "name": "HigherScoreOmitted",
  "inputs": []
 },
 {
  "type": "error",
  "name": "HostCannotEnter",
  "inputs": []
 },
 {
  "type": "error",
  "name": "InvalidContent",
  "inputs": []
 },
 {
  "type": "error",
  "name": "InvalidDeadline",
  "inputs": []
 },
 {
  "type": "error",
  "name": "InvalidFee",
  "inputs": []
 },
 {
  "type": "error",
  "name": "InvalidFromId",
  "inputs": []
 },
 {
  "type": "error",
  "name": "InvalidMetadata",
  "inputs": []
 },
 {
  "type": "error",
  "name": "InvalidPayoutBps",
  "inputs": []
 },
 {
  "type": "error",
  "name": "InvalidPlaces",
  "inputs": []
 },
 {
  "type": "error",
  "name": "InvalidRanking",
  "inputs": []
 },
 {
  "type": "error",
  "name": "InvalidScore",
  "inputs": []
 },
 {
  "type": "error",
  "name": "InvalidWinner",
  "inputs": []
 },
 {
  "type": "error",
  "name": "InvalidWinnerCount",
  "inputs": []
 },
 {
  "type": "error",
  "name": "LengthMismatch",
  "inputs": []
 },
 {
  "type": "error",
  "name": "NoEntry",
  "inputs": []
 },
 {
  "type": "error",
  "name": "NotHost",
  "inputs": []
 },
 {
  "type": "error",
  "name": "NothingToClaim",
  "inputs": []
 },
 {
  "type": "error",
  "name": "OwnableInvalidOwner",
  "inputs": [
   {
    "name": "owner",
    "type": "address",
    "internalType": "address"
   }
  ]
 },
 {
  "type": "error",
  "name": "OwnableUnauthorizedAccount",
  "inputs": [
   {
    "name": "account",
    "type": "address",
    "internalType": "address"
   }
  ]
 },
 {
  "type": "error",
  "name": "PrizeTooSmall",
  "inputs": []
 },
 {
  "type": "error",
  "name": "ReentrancyGuardReentrantCall",
  "inputs": []
 },
 {
  "type": "error",
  "name": "RenounceDisabled",
  "inputs": []
 },
 {
  "type": "error",
  "name": "SafeERC20FailedOperation",
  "inputs": [
   {
    "name": "token",
    "type": "address",
    "internalType": "address"
   }
  ]
 },
 {
  "type": "error",
  "name": "UnknownBounty",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   }
  ]
 },
 {
  "type": "error",
  "name": "UnknownEntry",
  "inputs": [
   {
    "name": "bountyId",
    "type": "uint256",
    "internalType": "uint256"
   },
   {
    "name": "entryId",
    "type": "uint256",
    "internalType": "uint256"
   }
  ]
 },
 {
  "type": "error",
  "name": "ZeroAddress",
  "inputs": []
 }
] as const
