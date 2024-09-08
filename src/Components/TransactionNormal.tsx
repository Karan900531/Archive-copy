import React, { useState, useEffect } from 'react';
import { erc20ABI, useChainId, useContractRead, useContractReads } from 'wagmi';
import { pairABI } from '../utils/abis/pairABI';
import { factoryABI } from '../utils/abis/factoryABI';
import { FACTORY_ADDRESS } from '../utils/address';
import 'firebase/database';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue } from 'firebase/database';
import styled from 'styled-components';
import axios from 'axios';
import { formatAddress } from '../utils/helpers';

interface ILiquidityInfoCardProps {
    token0: string;
    token1: string;
    pairAddress: string;
}

const Section = styled.section`
  padding: 20px 0;
  @media (max-width: 768px) {
    max-width:100%;
    overflow:auto;
    margin-left:0px;
  }
`;

const Container = styled.div`
  width: 100%;
  margin: 0 auto;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  margin-top: 30px;
  @media (max-width: 768px) {
    max-width:100%;
    overflow:auto;
  }
`;

const TableRow = styled.tr``;

const TableData = styled.td`
  padding: 10px;
  font-size: 14px;
  border-bottom: 1px solid #000;
`;

const Button = styled.button`
  background-color: #000;
  color: #ffba00;
  border: 1px solid #000;
  padding: 6px 10px;
  font-size: 15px;
  border-radius: 7px;
  cursor: pointer;
`;

const PaginationContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 20px;
`;

const PaginationButtons = styled.div`
  display: flex;
  gap: 10px;
`;

const PageNumber = styled.div`
  font-size: 14px;
`;

const LoaderContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
`;

const Header = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  margin-bottom: 20px;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

const MainTable = styled.div`
  width: 100%;
  background: var(--background);
  padding: 0 20px 20px;
  border-radius: 10px;

  .tablescroll {
    overflow-x: auto;

    &::-webkit-scrollbar {
      height: 2px;
    }

    &::-webkit-scrollbar-track {
      background: #000;
    }
    
    &::-webkit-scrollbar-thumb {
      background: #a37800;
    }
    
    &::-webkit-scrollbar-thumb:hover {
      background: #a37800;
    }

    @media (max-width: 768px) {
      width: 100%;
    }
  }
`;

const TableHead = styled.thead`
  background-color: #000;
  padding: 5px;
  height: 55px;

  th {
    padding: 10px;
    text-align: left;
    font-weight: bold;
  }

  tr {
    padding: 5px;
  }
`;



// Firebase Configuration
const firebaseConfig = {
  apiKey: 'AIzaSyBB58xp4eCEEZQBpl4MxTFy6neYRi3u08E',
  authDomain: 'trade-72ac8.firebaseapp.com',
  databaseURL: 'https://trade-72ac8-default-rtdb.firebaseio.com',
  projectId: 'trade-72ac8',
  storageBucket: 'trade-72ac8.appspot.com',
  messagingSenderId: '551388964718',
  appId: '1:551388964718:web:34cc942c546d24c669837f',
  measurementId: 'G-T79ZTREVMW'
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);

const ITEMS_PER_PAGE = 20;

const AuditedProjects: React.FC<ILiquidityInfoCardProps> = ({ token0, token1, pairAddress }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [userData, setUserData] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [token0Symbol, setToken0Symbol] = useState<string>('');
  const [token1Symbol, setToken1Symbol] = useState<string>('');
  const chainId = useChainId();
  const userDataRef = ref(database, `txnHistory/${pairAddress}`);

  const { data: pair } = useContractRead({
    abi: factoryABI,
    address: FACTORY_ADDRESS[chainId],
    functionName: 'getPair',
    args: [token0 as any, token1 as any],
  });

  const { data: token0Address } = useContractRead({
    abi: pairABI,
    address: pair as any,
    functionName: 'token0',
  });

  const { data: token1Address } = useContractRead({
    abi: pairABI,
    address: pair as any,
    functionName: 'token1',
  });

  const { data: tokenData } = useContractReads({
    contracts: [
      {
        abi: erc20ABI,
        address: token0Address || (token0 as any),
        functionName: 'symbol',
      },
      {
        abi: erc20ABI,
        address: token1Address || (token1 as any),
        functionName: 'symbol',
      },
    ],
  });

  useEffect(() => {
    if (tokenData) {
      setToken0Symbol(tokenData[0]?.result || token0);
      setToken1Symbol(tokenData[1]?.result || token1);
    }
  }, [tokenData, token0, token1]);

  useEffect(() => {
    const unsubscribe = onValue(userDataRef, (snapshot) => {
      const data = snapshot.val();
      console.log('Firebase data:', data); // Log the data for debugging
      const filteredData = data ? Object.values(data) : [];

      if (searchTerm) {
        const searchTermLC = searchTerm.toLowerCase();
        const searchResults = filteredData.filter((user: any) =>
          user.name.toLowerCase().includes(searchTermLC)
        );
        setUserData(searchResults.reverse());
      } else {
        setUserData(filteredData.reverse());
      }
      setLoading(false);
    });

    // Clean up listener on unmount
    return () => unsubscribe();
  }, [searchTerm, pairAddress]);

  const totalPages = Math.ceil(userData.length / ITEMS_PER_PAGE);
  const lastItemIndex = currentPage * ITEMS_PER_PAGE;
  const firstItemIndex = lastItemIndex - ITEMS_PER_PAGE;
  const displayedUserData = userData.slice(firstItemIndex, lastItemIndex);

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString(); // Convert to local time string
  };

  const createTableRow = (user: any, index: number) => (
    <TableRow key={user.userId || index}>
      <TableData>
        <a
          href={`https://8bitscan.com/tx/${user.txnHash}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#ffba00', textDecoration: 'none', backgroundColor: 'transparent' }}
        >
          {formatAddress(user.txnHash)}
        </a>
      </TableData>
      <TableData>
        <span>$ 
        {user.type === 'buy' ? (user.priceUsd * user.received).toFixed(7) : (user.priceUsd * user.amount).toFixed(7)}
          {/* {(user.priceUsd * user.received).toFixed(7)} */}
          </span>
      </TableData>
      <TableData>
        <span>{user.type === 'buy' ? (Number(user.amount) || 0).toFixed(7) : (Number(user.received) || 0).toFixed(7)}</span>
      </TableData>
      <TableData>
        <span>{user.type === 'buy' ? (Number(user.received) || 0).toFixed(7) : (Number(user.amount) || 0).toFixed(7)}</span>
      </TableData>
      <TableData style={{ color: user.type === 'buy' ? '#48bb78' : '#f56565' }}>
        <span>{user.type === 'buy' ? 'Buy' : 'Sell'}</span>
      </TableData>
      <TableData>
        <span>{formatDate(user.time)}</span>
      </TableData>
      <TableData>
        <span>{formatAddress(user.address)}</span>
      </TableData>
    </TableRow>
  );

  return (
    <Section>
      <Container>
        <Header>
          <header>
            <h2 style={{ display: 'flex', alignItems: 'center', fontSize: 26, fontWeight: 700, marginTop: 10, color: '#fff', marginLeft: 10 }}>
              Transactions History
            </h2>
          </header>
        </Header>
      </Container>
      <div style={{ display: 'flex', justifyContent: 'center', backgroundColor: 'rgb(28, 28, 28)', borderRadius: 10 }}>
        <MainTable>
          {loading ? (
            <LoaderContainer>
              <p>Loading...</p>
            </LoaderContainer>
          ) : (
            <div className="tablescroll">
              <Table>
                <TableHead>
                  <tr>
                    <th style={{ borderRadius: '10px 0 0 10px' }}>
                      <span style={{ marginLeft: '5px' }}>Txn. Hash</span>
                    </th>
                    <th style={{ minWidth: 'fit-content' }}>Value</th>
                    <th>Amount {token0Symbol}</th>
                    <th>Amount {token1Symbol}</th>
                    <th>Type</th>
                    <th>Time</th>
                    <th style={{ borderRadius: '0 10px 10px 0' }}>Address</th>
                  </tr>
                </TableHead>
                <tbody>
                  {displayedUserData.map((user, index) => createTableRow(user, index))}
                </tbody>
              </Table>
            </div>
          )}
          <PaginationContainer>
            <PageNumber>Page {currentPage} of {totalPages}</PageNumber>
            <PaginationButtons>
              <Button onClick={handlePreviousPage}>Previous</Button>
              <Button onClick={handleNextPage}>Next</Button>
            </PaginationButtons>
          </PaginationContainer>
        </MainTable>
      </div>
    </Section>
  );
};

export default AuditedProjects;
