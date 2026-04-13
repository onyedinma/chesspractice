import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    Box,
    VStack,
    HStack,
    Heading,
    Text,
    SimpleGrid,
    Card,
    CardBody,
    Badge,
    Progress,
    Stat,
    StatLabel,
    StatNumber,
    StatHelpText,
    Button,
    Spinner,
    Flex,
    Image,
    useToast
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { puzzlesAPI } from '../services/api';

interface PuzzleBank {
    id: number;
    name: string;
    description: string;
    difficulty: 'easy' | 'medium' | 'hard';
    time_limit_seconds: number;
    totalPuzzles: number;
    attempted: number;
    correct: number;
    accuracy: number;
    currentIndex: number;
    timerStarted: boolean;
    timeExpired: boolean;
}

const MotionSimpleGrid = motion(SimpleGrid);
const MotionCard = motion(Card);

const containerVariants = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1
        }
    }
};

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
};

const Home: React.FC = () => {
    const [banks, setBanks] = useState<PuzzleBank[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'standard' | 'timed'>('standard');
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const toast = useToast();

    useEffect(() => {
        if (user?.role === 'admin') {
            navigate('/admin');
            return;
        }
        loadBanks();
    }, [user, navigate]);

    const handleReset = async (bankId: number) => {
        try {
            const response = await puzzlesAPI.resetBank(bankId);
            if (response.data?.success) {
                toast({ title: 'Progress reset', status: 'success', duration: 2000 });
                loadBanks();
            }
        } catch (error) {
            toast({ title: 'Failed to reset progress', status: 'error' });
        }
    };

    const loadBanks = async () => {
        try {
            const response = await puzzlesAPI.getBanks();
            if (response.data?.success) {
                setBanks(response.data.banks);
            }
        } catch (error) {
            console.error('Failed to load banks:', error);
        } finally {
            setLoading(false);
        }
    };

    const getDifficultyColor = (difficulty: string) => {
        switch (difficulty) {
            case 'easy': return 'green';
            case 'medium': return 'orange';
            case 'hard': return 'red';
            default: return 'gray';
        }
    };

    const timedBanks = banks.filter(b => b.time_limit_seconds > 0);
    const untimedBanks = banks.filter(b => !b.time_limit_seconds || b.time_limit_seconds === 0);

    // Untimed Stats
    const untimedAttempted = untimedBanks.reduce((sum, b) => sum + b.attempted, 0);
    const untimedCorrect = untimedBanks.reduce((sum, b) => sum + b.correct, 0);
    const untimedAccuracy = untimedAttempted > 0 ? Math.round((untimedCorrect / untimedAttempted) * 100) : 0;

    // Timed Stats
    const timedTotalPuzzles = timedBanks.reduce((sum, b) => sum + b.totalPuzzles, 0);
    const timedAttempted = timedBanks.reduce((sum, b) => sum + b.attempted, 0);
    const timedCorrect = timedBanks.reduce((sum, b) => sum + b.correct, 0);
    // Success rate for timed is based on TOTAL available puzzles, treating unattempted as failed
    const timedSuccessRate = timedTotalPuzzles > 0 ? Math.round((timedCorrect / timedTotalPuzzles) * 100) : 0;

    const renderBankGrid = (bankList: PuzzleBank[]) => (
        <MotionSimpleGrid
            columns={{ base: 1, md: 2, lg: 3 }}
            spacing={8}
            variants={containerVariants}
            initial="hidden"
            animate="show"
        >
            {bankList.map((bank) => {
                const isTimed = bank.time_limit_seconds > 0;
                const failed = bank.attempted - bank.correct;
                // For timed banks, accuracy is strictly correct / total
                const successRate = isTimed
                    ? (bank.totalPuzzles > 0 ? Math.round((bank.correct / bank.totalPuzzles) * 100) : 0)
                    : bank.accuracy;

                return (
                    <MotionCard
                        key={bank.id}
                        cursor="pointer"
                        variants={itemVariants}
                        whileHover={{
                            y: -8,
                            boxShadow: '0 0 25px rgba(0, 188, 212, 0.2)',
                            borderColor: '#00BCD4',
                        }}
                        transition={{ type: 'spring', stiffness: 300 }}
                        onClick={() => navigate(`/practice/${bank.id}`)}
                    >
                        <CardBody>
                            <VStack align="stretch" spacing={4}>
                                <Flex justify="space-between" align="start">
                                    <Heading size="md" color="whiteAlpha.900">{bank.name}</Heading>
                                    <Badge
                                        colorScheme={getDifficultyColor(bank.difficulty)}
                                        variant="outline"
                                        px={2}
                                        py={1}
                                        borderRadius="full"
                                    >
                                        {bank.difficulty}
                                    </Badge>
                                </Flex>

                                <Text color="whiteAlpha.600" fontSize="sm" noOfLines={2} minH="40px">
                                    {bank.description || 'Practice puzzles in this category'}
                                </Text>

                                {isTimed && (
                                    <HStack spacing={2} mb={1}>
                                        <Badge colorScheme="purple" variant="subtle" fontSize="xs">
                                            ⏱️ {bank.time_limit_seconds}s Limit
                                        </Badge>
                                    </HStack>
                                )}

                                <Box>
                                    <Flex justify="space-between" mb={2}>
                                        <Text fontSize="xs" color="whiteAlpha.500" fontWeight="bold" textTransform="uppercase" letterSpacing="wider">Progress</Text>
                                        <Text fontSize="xs" color="whiteAlpha.800" fontWeight="bold">
                                            {bank.currentIndex}/{bank.totalPuzzles}
                                        </Text>
                                    </Flex>
                                    <Progress
                                        value={(bank.currentIndex / bank.totalPuzzles) * 100}
                                        colorScheme="cyan"
                                        size="sm"
                                        borderRadius="full"
                                        bg="whiteAlpha.100"
                                    />
                                </Box>

                                {bank.attempted > 0 && (
                                    <Box pt={2} borderTop="1px solid" borderColor="whiteAlpha.100">
                                        {isTimed ? (
                                            <VStack align="stretch" spacing={1}>
                                                <Flex justify="space-between">
                                                    <Text fontSize="xs" color="whiteAlpha.500">Success Rate:</Text>
                                                    <Text fontSize="xs" fontWeight="bold" color={successRate > 70 ? "green.300" : "orange.300"}>{successRate}%</Text>
                                                </Flex>
                                                <Flex justify="space-between" fontSize="xs" color="whiteAlpha.500">
                                                    <Text>Att: {bank.attempted}</Text>
                                                    <Text color="green.300">Pass: {bank.correct}</Text>
                                                    <Text color="red.300">Fail: {failed}</Text>
                                                </Flex>
                                            </VStack>
                                        ) : (
                                            <HStack justify="space-between">
                                                <Text fontSize="xs" color="whiteAlpha.500">
                                                    Accuracy: <Text as="span" color={bank.accuracy > 70 ? "green.300" : "orange.300"}>{bank.accuracy}%</Text>
                                                </Text>
                                                <Text fontSize="xs" color="whiteAlpha.500">
                                                    {bank.correct} correct
                                                </Text>
                                            </HStack>
                                        )}
                                    </Box>
                                )}

                                <Button
                                    variant={bank.currentIndex === 0 ? "solid" : "outline"}
                                    size="sm"
                                    w="full"
                                    mt={2}
                                    colorScheme="cyan"
                                    _hover={{
                                        bg: bank.currentIndex === 0 ? "brand.400" : "whiteAlpha.100"
                                    }}
                                >
                                    {bank.currentIndex === 0 ? 'Start' : 'Continue'}
                                </Button>
                                {(bank.attempted > 0 || bank.timeExpired) && (
                                    <Button
                                        variant="ghost"
                                        size="xs"
                                        w="full"
                                        colorScheme="red"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (window.confirm('Are you sure you want to reset your progress for this bank? This cannot be undone.')) {
                                                handleReset(bank.id);
                                            }
                                        }}
                                    >
                                        Retake (Reset Progress)
                                    </Button>
                                )}
                            </VStack>
                        </CardBody>
                    </MotionCard>
                );
            })}
        </MotionSimpleGrid>
    );

    return (
        <Box minH="100vh">
            {/* Hero Header */}
            <Box
                bg="whiteAlpha.50"
                backdropFilter="blur(10px)"
                borderBottom="1px solid"
                borderColor="whiteAlpha.100"
                py={6}
                px={6}
                position="sticky"
                top={0}
                zIndex={10}
            >
                <Flex maxW="1200px" mx="auto" justify="space-between" align="center">
                    <Box>
                        <HStack mb={1}>
                            <motion.div
                                initial={{ opacity: 0, scale: 0.5 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                            >
                                <Image
                                    src={`${process.env.PUBLIC_URL}/logo.png`}
                                    alt="Tender Chess"
                                    h="80px"
                                    objectFit="contain"
                                    filter="drop-shadow(0 0 5px rgba(255,255,255,0.2))"
                                />
                            </motion.div>
                        </HStack>
                        <Text color="whiteAlpha.700" fontSize="sm">Welcome back, {user?.name}!</Text>
                    </Box>
                    <HStack spacing={3}>
                        <Button variant="glass" size="sm" onClick={() => navigate('/history')} _hover={{ bg: 'whiteAlpha.200' }}>
                            📚 History
                        </Button>
                        <Button variant="glass" size="sm" onClick={logout} _hover={{ bg: 'whiteAlpha.200' }}>
                            Logout
                        </Button>
                    </HStack>
                </Flex>
            </Box>

            <Box maxW="1200px" mx="auto" p={6}>

                {/* View Toggles */}
                <Flex justify="center" mb={10}>
                    <HStack
                        p={1}
                        bg="whiteAlpha.100"
                        borderRadius="full"
                        spacing={0}
                        border="1px solid"
                        borderColor="whiteAlpha.200"
                    >
                        <Button
                            size="md"
                            variant="ghost"
                            borderRadius="full"
                            px={8}
                            colorScheme={viewMode === 'standard' ? 'cyan' : 'gray'}
                            bg={viewMode === 'standard' ? 'whiteAlpha.200' : 'transparent'}
                            color={viewMode === 'standard' ? 'cyan.300' : 'whiteAlpha.600'}
                            onClick={() => setViewMode('standard')}
                            _hover={{ color: 'cyan.200' }}
                        >
                            Section One
                        </Button>
                        <Button
                            size="md"
                            variant="ghost"
                            borderRadius="full"
                            px={8}
                            colorScheme={viewMode === 'timed' ? 'purple' : 'gray'}
                            bg={viewMode === 'timed' ? 'whiteAlpha.200' : 'transparent'}
                            color={viewMode === 'timed' ? 'purple.300' : 'whiteAlpha.600'}
                            onClick={() => setViewMode('timed')}
                            _hover={{ color: 'purple.200' }}
                        >
                            Section Two
                        </Button>
                    </HStack>
                </Flex>

                {viewMode === 'standard' ? (
                    <Box key="standard-section">
                        {/* Untimed Stats */}
                        <MotionCard
                            mb={6}
                            variant="glass"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            key="standard-stats"
                        >
                            <CardBody>
                                <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6}>
                                    <Stat>
                                        <StatLabel color="whiteAlpha.600">
                                            <HStack><Text>♟</Text><Text>Puzzles Solved</Text></HStack>
                                        </StatLabel>
                                        <StatNumber color="brand.200" fontSize="3xl">{untimedAttempted}</StatNumber>
                                        <StatHelpText color="whiteAlpha.500">{untimedCorrect} correct</StatHelpText>
                                    </Stat>
                                    <Stat>
                                        <StatLabel color="whiteAlpha.600">
                                            <HStack><Text>🎯</Text><Text>Accuracy</Text></HStack>
                                        </StatLabel>
                                        <StatNumber color="brand.300" fontSize="3xl">{untimedAccuracy}%</StatNumber>
                                        <StatHelpText color="whiteAlpha.500">Untimed accuracy</StatHelpText>
                                    </Stat>
                                    <Stat>
                                        <StatLabel color="whiteAlpha.600">
                                            <HStack><Text>📚</Text><Text>Banks</Text></HStack>
                                        </StatLabel>
                                        <StatNumber color="brand.400" fontSize="3xl">{untimedBanks.length}</StatNumber>
                                        <StatHelpText color="whiteAlpha.500">Available modules</StatHelpText>
                                    </Stat>
                                </SimpleGrid>
                            </CardBody>
                        </MotionCard>

                        {loading ? (
                            <Flex justify="center" py={10}>
                                <Spinner size="xl" color="brand.500" thickness="4px" speed="0.65s" emptyColor="gray.800" />
                            </Flex>
                        ) : (
                            renderBankGrid(untimedBanks)
                        )}
                    </Box>
                ) : (
                    <Box key="timed-section">
                        {/* Timed Stats */}
                        <MotionCard
                            mb={6}
                            variant="glass"
                            borderColor="purple.500"
                            bg="whiteAlpha.50"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            key="timed-stats"
                        >
                            <CardBody>
                                <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6}>
                                    <Stat>
                                        <StatLabel color="whiteAlpha.600">
                                            <HStack><Text>⚡</Text><Text>Speed Puzzles</Text></HStack>
                                        </StatLabel>
                                        <StatNumber color="purple.200" fontSize="3xl">{timedAttempted}</StatNumber>
                                        <StatHelpText color="whiteAlpha.500">{timedCorrect} successful</StatHelpText>
                                    </Stat>
                                    <Stat>
                                        <StatLabel color="whiteAlpha.600">
                                            <HStack><Text>🚀</Text><Text>Performance</Text></HStack>
                                        </StatLabel>
                                        <StatNumber color="purple.300" fontSize="3xl">{timedSuccessRate}%</StatNumber>
                                        <StatHelpText color="whiteAlpha.500">Under time pressure</StatHelpText>
                                    </Stat>
                                    <Stat>
                                        <StatLabel color="whiteAlpha.600">
                                            <HStack><Text>🔥</Text><Text>Challenges</Text></HStack>
                                        </StatLabel>
                                        <StatNumber color="purple.400" fontSize="3xl">{timedBanks.length}</StatNumber>
                                        <StatHelpText color="whiteAlpha.500">Time-limited modes</StatHelpText>
                                    </Stat>
                                </SimpleGrid>
                            </CardBody>
                        </MotionCard>

                        {!loading && timedBanks.length > 0 ? (
                            renderBankGrid(timedBanks)
                        ) : !loading ? (
                            <Flex justify="center" py={12} bg="whiteAlpha.50" borderRadius="xl" border="1px dashed" borderColor="whiteAlpha.200">
                                <VStack spacing={3}>
                                    <Text fontSize="4xl">⏱️</Text>
                                    <Text color="whiteAlpha.600" fontSize="lg">No timed challenges available yet.</Text>
                                    <Text color="whiteAlpha.400" fontSize="sm">Check back later or ask your instructor!</Text>
                                </VStack>
                            </Flex>
                        ) : null}
                    </Box>
                )}

            </Box>
        </Box>
    );
};

export default Home;
