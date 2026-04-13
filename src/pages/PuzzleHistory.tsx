import React, { useState, useEffect } from 'react';
import {
    Box,
    VStack,
    HStack,
    Heading,
    Text,
    Button,
    Card,
    CardBody,
    Badge,
    Spinner,
    useToast,
    Flex,
    SimpleGrid,
    useDisclosure,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalCloseButton,
    Accordion,
    AccordionItem,
    AccordionButton,
    AccordionPanel,
    AccordionIcon
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { Chessboard } from 'react-chessboard';
import { puzzlesAPI } from '../services/api';

interface AttemptHistory {
    attemptId: number;
    puzzleId: number;
    fen: string;
    correctMove: string;
    studentMove: string;
    isCorrect: boolean;
    hint: string | null;
    instruction: string | null;
    explanation: string | null;
    bankId: number;
    bankName: string;
    attemptedAt: string;
    timeTaken: number | null;
    sessionTime: number | null;
}

const PuzzleHistory: React.FC = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const { isOpen, onOpen, onClose } = useDisclosure();

    const [history, setHistory] = useState<AttemptHistory[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedAttempt, setSelectedAttempt] = useState<AttemptHistory | null>(null);

    useEffect(() => {
        loadHistory();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const loadHistory = async () => {
        try {
            const response = await puzzlesAPI.getHistory();
            if (response.data?.success) {
                setHistory(response.data.history);
            }
        } catch (error) {
            console.error('Failed to load history:', error);
            toast({ title: 'Failed to load history', status: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const openDetails = (attempt: AttemptHistory) => {
        setSelectedAttempt(attempt);
        onOpen();
    };

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Group by bank
    const groupedByBank = history.reduce((acc, attempt) => {
        if (!acc[attempt.bankName]) {
            acc[attempt.bankName] = [];
        }
        acc[attempt.bankName].push(attempt);
        return acc;
    }, {} as Record<string, AttemptHistory[]>);

    if (loading) {
        return (
            <Flex minH="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.500" />
            </Flex>
        );
    }

    return (
        <Box minH="100vh" p={6}>
            <Box maxW="1200px" mx="auto">
                {/* Header */}
                <Flex justify="space-between" align="center" mb={6}>
                    <HStack>
                        <Button variant="ghost" onClick={() => navigate('/')}>
                            ← Back
                        </Button>
                        <Heading size="lg" color="whiteAlpha.900">
                            Puzzle History
                        </Heading>
                    </HStack>
                    <Badge colorScheme="cyan" fontSize="md" px={3} py={1}>
                        {history.length} attempts
                    </Badge>
                </Flex>

                {history.length === 0 ? (
                    <Card variant="glass" textAlign="center">
                        <CardBody py={12}>
                            <Text fontSize="48px" mb={4}>📚</Text>
                            <Heading size="md" color="whiteAlpha.800" mb={2}>No puzzle history yet</Heading>
                            <Text color="whiteAlpha.600" mb={4}>Start solving puzzles to build your history!</Text>
                            <Button colorScheme="cyan" onClick={() => navigate('/')}>
                                Go to Puzzles
                            </Button>
                        </CardBody>
                    </Card>
                ) : (
                    <Accordion allowMultiple defaultIndex={[0]}>
                        {Object.entries(groupedByBank).map(([bankName, attempts]) => (
                            <AccordionItem key={bankName} border="none" mb={4} bg="whiteAlpha.50" borderRadius="md">
                                <h2>
                                    <AccordionButton _expanded={{ bg: 'whiteAlpha.100', color: 'brand.400' }} borderRadius="md">
                                        <Box as="span" flex='1' textAlign='left'>
                                            <Heading size="md" color="whiteAlpha.800">
                                                {bankName} <Badge ml={2} colorScheme="cyan">{attempts.length}</Badge>
                                            </Heading>
                                        </Box>
                                        <AccordionIcon />
                                    </AccordionButton>
                                </h2>
                                <AccordionPanel pb={4}>
                                    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={4}>
                                        {attempts.map((attempt) => (
                                            <Card
                                                key={attempt.attemptId}
                                                variant="glass"
                                                cursor="pointer"
                                                _hover={{ borderColor: 'brand.500' }}
                                                onClick={() => openDetails(attempt)}
                                            >
                                                <CardBody p={3}>
                                                    <Flex gap={3}>
                                                        {/* Mini board preview */}
                                                        <Box w="80px" h="80px" flexShrink={0}>
                                                            <Chessboard
                                                                position={attempt.fen}
                                                                customDarkSquareStyle={{ backgroundColor: '#00BCD4' }}
                                                                customLightSquareStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                                                            />
                                                        </Box>
                                                        <VStack align="start" spacing={1} flex="1">
                                                            <HStack>
                                                                <Badge colorScheme={attempt.isCorrect ? 'green' : 'red'}>
                                                                    {attempt.isCorrect ? '✓ Correct' : '✗ Wrong'}
                                                                </Badge>
                                                            </HStack>
                                                            <Text fontSize="sm" color="whiteAlpha.700">
                                                                Your move: <strong>{attempt.studentMove}</strong>
                                                            </Text>
                                                            {!attempt.isCorrect && (
                                                                <Text fontSize="xs" color="green.300">
                                                                    Answer: {attempt.correctMove}
                                                                </Text>
                                                            )}
                                                            <Text fontSize="xs" color="whiteAlpha.500">
                                                                {formatDate(attempt.attemptedAt)}
                                                            </Text>
                                                            {attempt.timeTaken !== null && (
                                                                <HStack>
                                                                    <Badge colorScheme="purple" variant="outline" fontSize="xs">
                                                                        ⏱️ {attempt.timeTaken}s
                                                                    </Badge>
                                                                    {attempt.sessionTime !== null && (
                                                                        <Badge colorScheme="orange" variant="outline" fontSize="xs">
                                                                            Total: {attempt.sessionTime}s
                                                                        </Badge>
                                                                    )}
                                                                </HStack>
                                                            )}
                                                        </VStack>
                                                    </Flex>
                                                </CardBody>
                                            </Card>
                                        ))}
                                    </SimpleGrid>
                                </AccordionPanel>
                            </AccordionItem>
                        ))}
                    </Accordion>
                )}

                {/* Detail Modal */}
                <Modal isOpen={isOpen} onClose={onClose} size="xl">
                    <ModalOverlay backdropFilter="blur(5px)" />
                    <ModalContent bg="gray.900" border="1px solid" borderColor="whiteAlpha.200">
                        <ModalHeader color="white">
                            Puzzle Review
                            <Badge ml={3} colorScheme={selectedAttempt?.isCorrect ? 'green' : 'red'}>
                                {selectedAttempt?.isCorrect ? 'Correct' : 'Incorrect'}
                            </Badge>
                        </ModalHeader>
                        <ModalCloseButton color="white" />
                        <ModalBody pb={6}>
                            {selectedAttempt && (
                                <VStack spacing={4} align="stretch">
                                    <Box w="100%" maxW="400px" mx="auto" sx={{ aspectRatio: '1 / 1' }}>
                                        <Chessboard
                                            position={selectedAttempt.fen}
                                            customDarkSquareStyle={{ backgroundColor: '#00BCD4' }}
                                            customLightSquareStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                                        />
                                    </Box>

                                    {selectedAttempt.instruction && (
                                        <Box bg="blue.500" p={3} borderRadius="md">
                                            <Text color="white" fontWeight="bold">{selectedAttempt.instruction}</Text>
                                        </Box>
                                    )}

                                    <SimpleGrid columns={2} spacing={4}>
                                        <Box>
                                            <Text color="whiteAlpha.600" fontSize="sm">Your Move</Text>
                                            <Badge colorScheme={selectedAttempt.isCorrect ? 'green' : 'red'} fontSize="lg">
                                                {selectedAttempt.studentMove}
                                            </Badge>
                                        </Box>
                                        <Box>
                                            <Text color="whiteAlpha.600" fontSize="sm">Correct Move</Text>
                                            <Badge colorScheme="green" fontSize="lg">
                                                {selectedAttempt.correctMove}
                                            </Badge>
                                        </Box>
                                    </SimpleGrid>

                                    {selectedAttempt.explanation && (
                                        <Box bg="whiteAlpha.100" p={3} borderRadius="md">
                                            <Text color="whiteAlpha.600" fontSize="xs" mb={1}>Explanation</Text>
                                            <Text color="whiteAlpha.900">{selectedAttempt.explanation}</Text>
                                        </Box>
                                    )}

                                    {selectedAttempt.hint && (
                                        <Box bg="yellow.800" p={3} borderRadius="md">
                                            <Text color="yellow.200" fontSize="xs" mb={1}>💡 Hint</Text>
                                            <Text color="white">{selectedAttempt.hint}</Text>
                                        </Box>
                                    )}

                                    <Text color="whiteAlpha.500" fontSize="xs" textAlign="center">
                                        Attempted {formatDate(selectedAttempt.attemptedAt)}
                                        {selectedAttempt.timeTaken !== null && ` • Time taken: ${selectedAttempt.timeTaken}s`}
                                    </Text>
                                </VStack>
                            )}
                        </ModalBody>
                    </ModalContent>
                </Modal>
            </Box>
        </Box>
    );
};

export default PuzzleHistory;
