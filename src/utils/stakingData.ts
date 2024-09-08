import { IStakingCollection } from "../constants/types";

import architect from "../Assets/Collection/architect.jpeg";
import earlybird from "../Assets/Collection/earlybird.jpeg";
import elite from "../Assets/Collection/elite.jpeg";
import nodeknight from "../Assets/Collection/nodeknight.jpeg";
import torchbearer from "../Assets/Collection/torch.jpeg";

export const stakingNftCollections: IStakingCollection[] = [
  {
    name: "Architect",
    countOfNft: 75,
    nftContract: "0x30eEDD9977f5233411e130C45928660594598Ae7",
    stakingAddress: "0x3ad3071Cb385f0Fcd9B5AC2755Aa0417813CD40e",
    image: architect,
    symbol: "8BCAR",
  },
  {
    name: "Early Bird",
    countOfNft: 25,
    nftContract: "0xfaabc49f9866aece14baa0ff797eeca26cd5e351",
    stakingAddress: "0x19EaBBB59A280B4FB2be8a9FC6d86A402a5DF232",
    image: earlybird,
    symbol: "8BCEB",
  },
  {
    name: "Torch Bearer",
    countOfNft: 75,
    nftContract: "0x87e0919c70fc56bb7ea249a6a2fd6d56d43c7eb3",
    stakingAddress: "0xaB629c7557C079aAE07D8dcBa2A81445a7460e5A",
    image: torchbearer,
    symbol: "8BCTB",
  },
  {
    name: "Elite",
    countOfNft: 50,
    nftContract: "0x9102f2e78342fe5f8eef17609b54215ca0605ecd",
    stakingAddress: "0x47d91287Ef5A527654591144945DBC01C1dfF56C",
    image: elite,
    symbol: "8BCEL",
  },
  {
    name: "Node Knight",
    countOfNft: 275,
    nftContract: "0x7f495e679f4ec7dcd1d1e0e1dd3f6ec967c8e99f",
    stakingAddress: "0x67c38999152dFcA07295FdEf9F3E7b6016d89216",
    image: nodeknight,
    symbol: "8BCNK",
  },
];
