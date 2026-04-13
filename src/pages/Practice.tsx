import React, { useState, useEffect, useCallback, useRef } from 'react';
import { puzzlesAPI as puzzlesResetAPI } from '../services/api';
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
    Progress,
    Spinner,
    useToast,
    Flex,
    Alert,
    AlertIcon,
    Icon
} from '@chakra-ui/react';
import { FaArrowRight, FaCheck } from 'react-icons/fa';
import { useParams, useNavigate } from 'react-router-dom';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { puzzlesAPI } from '../services/api';

interface Puzzle {
    id: number;
    fen: string;
    hint: string | null;
    instruction: string | null;
    explanation: string | null;
    bankName: string;
    correctMove: string;
}

interface PuzzleProgress {
    current: number;
    total: number;
}

const Practice: React.FC = () => {
    const { bankId } = useParams<{ bankId: string }>();
    const navigate = useNavigate();
    const toast = useToast();

    // Game state for the interactive board
    const [game, setGame] = useState(new Chess());
    const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
    const [progress, setProgress] = useState<PuzzleProgress | null>(null);
    const [loading, setLoading] = useState(true);
    const [completed, setCompleted] = useState(false);

    // Time limit state
    const [timeLimit, setTimeLimit] = useState(0);
    const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
    const puzzleStartTime = useRef(Date.now());
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    // UI state
    const [result, setResult] = useState<'correct' | 'incorrect' | null>(null);
    const [correctMove, setCorrectMove] = useState<string | null>(null);
    const [showHint, setShowHint] = useState(false);

    const loadNextPuzzle = useCallback(async () => {
        if (!bankId) return;
        setLoading(true);
        setResult(null);
        setCorrectMove(null);
        setShowHint(false);

        try {
            const response = await puzzlesAPI.getNextPuzzle(parseInt(bankId));
            console.log('Puzzle API response:', response.data);

            if (response.data?.success) {
                // Update time limit info
                if (response.data.timeLimit !== undefined) {
                    setTimeLimit(response.data.timeLimit);
                }
                if (response.data.timeRemaining !== undefined) {
                    setTimeRemaining(response.data.timeRemaining);
                }

                if (response.data.completed) {
                    setCompleted(true);
                    setPuzzle(null);
                } else {
                    const newPuzzle = response.data.puzzle;
                    console.log('Loaded puzzle:', newPuzzle);
                    console.log('Puzzle FEN:', newPuzzle.fen);

                    setPuzzle(newPuzzle);
                    setProgress(response.data.progress);

                    // Initialize chess instance with the puzzle FEN
                    try {
                        const newGame = new Chess(newPuzzle.fen);
                        console.log('Chess game initialized. Turn:', newGame.turn());
                        setGame(newGame);
                    } catch (e) {
                        console.error("Invalid FEN:", newPuzzle.fen, e);
                        setGame(new Chess());
                    }
                }
            }
        } catch (err) {
            console.error('Failed to load puzzle', err);
            toast({ title: 'Failed to load puzzle', status: 'error' });
        } finally {
            setLoading(false);
        }
    }, [bankId, toast]);

    useEffect(() => {
        loadNextPuzzle();

        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [loadNextPuzzle]);

    // Timer effect
    useEffect(() => {
        if (timeLimit > 0 && timeRemaining !== null && timeRemaining > 0 && !completed) {
            timerRef.current = setInterval(() => {
                setTimeRemaining(prev => {
                    if (prev === null || prev <= 0) {
                        clearInterval(timerRef.current!);
                        if (prev === 0) setCompleted(true); // Auto complete when timer hits 0
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [timeLimit, completed]); // timeRemaining not needed - using setter callback pattern

    // Check for timer expiration to trigger completion view update if needed
    useEffect(() => {
        if (timeRemaining === 0 && timeLimit > 0 && !completed) {
            setCompleted(true);
            setPuzzle(null);
        }
    }, [timeRemaining, timeLimit, completed]);


    // Using the same pattern as admin PuzzleCreator
    // react-chessboard v4: onPieceDrop(sourceSquare, targetSquare, piece) where piece is a string like 'wP', 'bQ'
    const onDrop = (sourceSquare: string, targetSquare: string, piece: string) => {
        if (!puzzle || result !== null) return false;

        try {
            const gameCopy = new Chess(game.fen());

            // piece is a string like 'wP', 'bQ' - first char is color
            const movingPieceColor = piece[0] === 'w' ? 'w' : 'b';

            // If it's not this piece's turn, switch the turn in the FEN
            if (gameCopy.turn() !== movingPieceColor) {
                const currentFen = gameCopy.fen();
                const parts = currentFen.split(' ');
                parts[1] = movingPieceColor; // Switch turn to match the piece being moved
                const newFen = parts.join(' ');
                try {
                    gameCopy.load(newFen);
                } catch (e) {
                    console.warn('Failed to switch turn:', e);
                    return false;
                }
            }

            // Attempt move
            const move = gameCopy.move({
                from: sourceSquare,
                to: targetSquare,
                promotion: 'q', // Always promote to queen for simplicity
            });

            if (move === null) {
                console.log('Move rejected by chess.js');
                return false;
            }

            console.log('Move accepted:', move.san);

            // Update local board state immediately for visual feedback
            setGame(gameCopy);

            // Submit the move to check if it's correct
            submitMove(move.san);

            return true;
        } catch (error) {
            console.error('Move error:', error);
            return false;
        }
    };

    const submitMove = async (moveSan: string) => {
        if (!puzzle) return;

        try {
            const now = Date.now();
            const individualTime = Math.round((now - puzzleStartTime.current) / 1000);
            const cumulativeTime = timeLimit > 0 && timeRemaining !== null ? (timeLimit - timeRemaining) : null;

            const response = await puzzlesAPI.submitAnswer(puzzle.id, moveSan, individualTime, cumulativeTime);

            if (response.data?.success) {
                if (response.data.correct) {
                    setResult('correct');
                    // No toast for timed mode to keep flow smooth? Or keep it? keeping it is fine.
                    toast({ title: '✓ Correct!', status: 'success', duration: 1000 });
                } else {
                    setResult('incorrect');
                    setCorrectMove(response.data.correctMove);
                }

                // Auto-advance for timed challenges
                if (timeLimit > 0) {
                    setTimeout(() => {
                        loadNextPuzzle();
                    }, 1000);
                }
            }
        } catch (err) {
            console.error('Submit error:', err);
            toast({ title: 'Failed to submit answer', status: 'error' });
        }
    };

    const getTurn = (fen: string): string => {
        const parts = fen.split(' ');
        return parts[1] === 'w' ? 'White' : 'Black';
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    if (loading) {
        return (
            <Flex minH="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.500" />
            </Flex>
        );
    }

    const handleRetry = async () => {
        if (!bankId) return;
        try {
            const response = await puzzlesResetAPI.resetBank(parseInt(bankId));
            if (response.data?.success) {
                setCompleted(false);
                setTimeRemaining(null);
                setTimeLimit(0);
                setProgress(null);
                setPuzzle(null);
                loadNextPuzzle();
            }
        } catch (err) {
            console.error('Reset error:', err);
            toast({ title: 'Failed to reset. Please try again.', status: 'error' });
        }
    };

    if (completed) {
        return (
            <Flex minH="100vh" align="center" justify="center" p={6}>
                <Card maxW="500px" variant="glass" textAlign="center">
                    <CardBody p={8}>
                        <VStack spacing={6}>
                            <Text fontSize="64px">
                                {timeLimit > 0 && timeRemaining === 0 ? '⏰' : '🎉'}
                            </Text>
                            <Heading color="whiteAlpha.900">
                                {timeLimit > 0 && timeRemaining === 0 ? "Time's Up!" : "Congratulations!"}
                            </Heading>
                            <Text color="whiteAlpha.800">
                                {timeLimit > 0 && timeRemaining === 0
                                    ? `You managed to solve ${progress?.current || 0} puzzles in ${formatTime(timeLimit)}.`
                                    : "You've completed all puzzles in this bank!"
                                }
                            </Text>
                            <HStack spacing={4}>
                                <Button variant="solid" onClick={() => navigate('/')}>
                                    Back to Home
                                </Button>
                                <Button
                                    variant="outline"
                                    colorScheme="cyan"
                                    onClick={handleRetry}
                                    _hover={{ bg: 'whiteAlpha.200' }}
                                >
                                    🔄 Try Again
                                </Button>
                            </HStack>
                        </VStack>
                    </CardBody>
                </Card>
            </Flex>
        );
    }

    return (
        <Box minH="100vh" p={4}>
            <Box maxW="800px" mx="auto">
                {/* Header */}
                <Flex justify="space-between" align="center" mb={4}>
                    <Button variant="ghost" color="whiteAlpha.800" _hover={{ bg: 'whiteAlpha.200' }} onClick={() => navigate('/')}>
                        ← Back
                    </Button>
                    <Heading size="md" color="whiteAlpha.900">{puzzle?.bankName}</Heading>

                    <HStack>
                        {timeLimit > 0 && timeRemaining !== null && (
                            <HStack spacing={2} bg="blackAlpha.400" px={3} py={1} borderRadius="full" border="1px solid" borderColor={timeRemaining < 10 ? "red.400" : "whiteAlpha.300"}>
                                <Text>⏱️</Text>
                                <Text fontFamily="monospace" fontWeight="bold" color={timeRemaining < 10 ? "red.300" : "white"}>
                                    {formatTime(timeRemaining)}
                                </Text>
                            </HStack>
                        )}
                        <Badge colorScheme="cyan" variant="solid" fontSize="md" px={3} py={1} borderRadius="full">
                            {progress?.current}/{progress?.total}
                        </Badge>
                    </HStack>
                </Flex>

                {/* Progress bar */}
                {progress && (
                    <Progress
                        value={(progress.current / progress.total) * 100}
                        colorScheme={timeLimit > 0 ? "purple" : "cyan"}
                        mb={6}
                        borderRadius="full"
                        size="xs"
                        bg="whiteAlpha.200"
                    />
                )}

                {/* Chessboard */}
                <Box mb={6}>
                    <VStack spacing={4}>
                        {puzzle && puzzle.instruction && (
                            <Alert status="info" borderRadius="md" bg="blue.500" color="white" variant="solid" maxW="480px" w="100%">
                                <AlertIcon color="white" />
                                <Text fontWeight="bold">{puzzle.instruction}</Text>
                            </Alert>
                        )}

                        <Box
                            w="100%"
                            maxW="480px"
                            borderRadius="lg"
                            boxShadow={result ? `0 0 20px ${result === 'correct' ? '#48BB78' : '#F56565'}` : '0 0 20px rgba(0, 188, 212, 0.3)'}
                            border={result ? `4px solid ${result === 'correct' ? '#48BB78' : '#F56565'}` : 'none'}
                            bg="gray.800"
                            p={1}
                        >
                            <Chessboard
                                position={game.fen()}
                                onPieceDrop={onDrop}
                                boardOrientation={getTurn(puzzle?.fen || '') === 'White' ? 'white' : 'black'}
                                customDarkSquareStyle={{ backgroundColor: '#00BCD4' }}
                                customLightSquareStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                                snapToCursor={true}
                            />
                        </Box>

                    </VStack>
                </Box>

                {/* Result feedback */}
                {result === 'incorrect' && (
                    <Alert status="error" mb={4} borderRadius="md" variant="subtle" bg="red.500" color="white" flexDirection="column" alignItems="start">
                        <HStack align="start" mb={2}>
                            <AlertIcon color="white" />
                            <Box>
                                <Text fontWeight="bold">Incorrect!</Text>
                                <Text>The correct move was: <strong>{correctMove}</strong></Text>
                            </Box>
                        </HStack>
                        {puzzle?.explanation && (
                            <Box pl={8} mb={2}>
                                <Text fontSize="sm" fontStyle="italic">{puzzle.explanation}</Text>
                            </Box>
                        )}
                        {timeLimit === 0 && (
                            <Button
                                size="sm"
                                colorScheme="cyan"
                                variant="outline"
                                rightIcon={<Icon as={progress && progress.current >= progress.total ? FaCheck : FaArrowRight as any} />}
                                onClick={progress && progress.current >= progress.total ? () => navigate('/') : loadNextPuzzle}
                                _hover={{ bg: 'whiteAlpha.200' }}
                                alignSelf="flex-end"
                            >
                                {progress && progress.current >= progress.total ? 'Finish Session' : 'Try Next Puzzle'}
                            </Button>
                        )}
                        {timeLimit > 0 && (
                            <Text fontSize="xs" alignSelf="flex-end" fontStyle="italic">Next puzzle coming up...</Text>
                        )}
                    </Alert>
                )}

                {result === 'correct' && (
                    <Alert status="success" mb={4} borderRadius="md" variant="subtle" bg="green.500" color="white" flexDirection="column" alignItems="start">
                        <HStack align="start" mb={2}>
                            <AlertIcon color="white" />
                            <Text fontWeight="bold">Correct!</Text>
                        </HStack>
                        {puzzle?.explanation && (
                            <Box pl={8} mb={2}>
                                <Text fontSize="sm">{puzzle.explanation}</Text>
                            </Box>
                        )}
                        {timeLimit === 0 && (
                            <Button
                                size="sm"
                                colorScheme="cyan"
                                variant="solid"
                                rightIcon={<Icon as={progress && progress.current >= progress.total ? FaCheck : FaArrowRight as any} />}
                                onClick={loadNextPuzzle}
                                alignSelf="flex-end"
                            >
                                {progress && progress.current >= progress.total ? 'Finish' : 'Next Puzzle'}
                            </Button>
                        )}
                        {timeLimit > 0 && (
                            <Text fontSize="xs" alignSelf="flex-end" fontStyle="italic">Next puzzle coming up...</Text>
                        )}
                    </Alert>
                )}

                {/* Hints */}
                <HStack justify="center" spacing={4} mb={6}>
                    {puzzle?.hint && !showHint && !result && (
                        <Button
                            colorScheme="yellow"
                            variant="outline"
                            onClick={() => setShowHint(true)}
                            _hover={{ bg: 'whiteAlpha.100' }}
                        >
                            💡 Show Hint
                        </Button>
                    )}
                </HStack>

                {showHint && puzzle?.hint && (
                    <Alert status="info" mb={6} borderRadius="md" bg="blue.500" color="white">
                        <AlertIcon color="white" />
                        <Text>{puzzle.hint}</Text>
                    </Alert>
                )}
            </Box>
        </Box>
    );
};

export default Practice;
