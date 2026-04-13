import React, { useState } from 'react';
import {
    Box,
    Button,
    Container,
    Flex,
    Heading,
    Text,
    Card,
    CardBody,
    FormControl,
    FormLabel,
    Input,
    useToast,
    VStack,
    HStack,
    Alert,
    AlertIcon,
    Textarea
} from '@chakra-ui/react';
import { useParams, useNavigate } from 'react-router-dom';
import { Chess, Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { adminAPI } from '../../services/api';

const PuzzleCreator: React.FC = () => {
    const { bankId } = useParams<{ bankId: string }>();
    const navigate = useNavigate();
    const toast = useToast();

    const [game, setGame] = useState(new Chess());
    const [fen, setFen] = useState(game.fen());
    const [hint, setHint] = useState('');
    const [instruction, setInstruction] = useState('');
    const [explanation, setExplanation] = useState('');
    const [solution, setSolution] = useState('');
    const [saving, setSaving] = useState(false);
    const [mode, setMode] = useState<'setup' | 'solve'>('setup');
    const [startFen, setStartFen] = useState(game.fen());

    // Allow user to make moves to set up the board position
    // react-chessboard v4: onPieceDrop(sourceSquare, targetSquare, piece) where piece is a string like 'wP', 'bQ'
    const onDrop = (sourceSquare: string, targetSquare: string, piece: string) => {
        // piece is already a string like 'wP', 'bQ' in v4
        const pieceType = piece;

        try {
            const gameCopy = new Chess(game.fen());

            if (mode === 'setup') {
                // Regular move: moving existing piece on the board
                console.log('Setup move:', sourceSquare, 'to', targetSquare, 'piece:', pieceType);

                // 1. Remove piece from source
                gameCopy.remove(sourceSquare as Square);

                // 2. Add piece to target (replacing any piece there)
                gameCopy.remove(targetSquare as Square);
                const color = pieceType[0] === 'w' ? 'w' : 'b';
                let type = pieceType[1].toLowerCase() as any;

                // Auto-promote pawns on 1st/8th ranks to Queens to prevent invalid board errors
                if (type === 'p' && (targetSquare[1] === '1' || targetSquare[1] === '8')) {
                    type = 'q';
                }

                const result = gameCopy.put({ type, color }, targetSquare as Square);

                if (!result) {
                    console.warn('Failed to put piece:', type, color, targetSquare);
                }

                setGame(gameCopy);
                const newFen = gameCopy.fen();
                setFen(newFen);
                setStartFen(newFen);
                return true;
            } else {
                // Solve mode: Enforce legal moves
                // Determine the color of the piece being moved
                const movingPieceColor = pieceType[0] === 'w' ? 'w' : 'b';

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

                const move = gameCopy.move({
                    from: sourceSquare,
                    to: targetSquare,
                    promotion: 'q',
                });

                if (move === null) return false;

                // We just made the winning move!
                setSolution(move.san);
                setGame(gameCopy);
                setFen(gameCopy.fen());
                toast({ title: `Solution recorded: ${move.san}`, status: 'success' });
                return true;
            }
        } catch (error) {
            console.error('onDrop error:', error);
            // If we catch an error (e.g. Invalid FEN construction), we return false so board snaps back
            return false;
        }
    };

    const handleFenChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newFen = e.target.value;
        setFen(newFen);
        try {
            const newGame = new Chess(newFen);
            setGame(newGame);
            setStartFen(newFen);
            setSolution(''); // Reset solution if position changes
        } catch (error) {
            // Invalid FEN
        }
    };

    const savePuzzle = async () => {
        if (!bankId || !solution) return;
        setSaving(true);
        try {
            // We save the START FEN (before the move) and the SOLUTION (the move)
            // But wait, if mode is 'solve', we already moved.
            // We need the FEN *before* the move.
            // Let's use startFen which we captured when switching to solve mode or ensuring it's set.

            // Logic correction:
            // 1. Setup mode: User plays moves to get to position. `game` updates. `startFen` updates.
            // 2. User Enter "Record Solution" mode. `startFen` is locked to current `game` state.
            // 3. User makes 1 move. `solution` is set. `game` updates.
            // 4. We save `startFen` (the puzzle state) and `solution`.

            await adminAPI.addPuzzle(parseInt(bankId), startFen, solution, hint, instruction, explanation);
            toast({ title: 'Puzzle added successfully!', status: 'success' });

            // Reset for next puzzle, maybe keep same position or reset to start?
            // Let's reset solution but keep position to allow variations?
            // Or reset to last played position?
            setSolution('');
            setGame(new Chess(startFen)); // Undoes the solution move
            setMode('setup');
        } catch (error) {
            console.error(error);
            toast({ title: 'Failed to save puzzle', status: 'error' });
        } finally {
            setSaving(false);
        }
    };

    const toggleMode = () => {
        if (mode === 'setup') {
            setMode('solve');
            setStartFen(game.fen()); // Lock in the starting position for the puzzle
            toast({ title: 'Make the winning move now!', status: 'info' });
        } else {
            setMode('setup');
            setSolution('');
            setGame(new Chess(startFen)); // Revert to the setup position
        }
    };

    const resetBoard = () => {
        const newGame = new Chess();
        setGame(newGame);
        setFen(newGame.fen());
        setStartFen(newGame.fen());
        setSolution('');
        setMode('setup');
    };

    const clearBoard = () => {
        // chess.js requires kings to be present for a valid position.
        // We initialize with Kings on e1 and e8.
        const kingsOnlyFen = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';
        try {
            const newGame = new Chess(kingsOnlyFen);
            setGame(newGame);
            setFen(newGame.fen());
            setStartFen(newGame.fen());
            setSolution('');
        } catch (error) {
            console.error("Failed to clear board:", error);
            toast({ title: 'Error clearing board', status: 'error' });
        }
    };

    const toggleTurn = () => {
        const currentFen = game.fen();
        const parts = currentFen.split(' ');
        parts[1] = parts[1] === 'w' ? 'b' : 'w'; // Switch turn
        const newFen = parts.join(' ');

        try {
            const newGame = new Chess(newFen);
            setGame(newGame);
            setFen(newFen);
            setStartFen(newFen);
        } catch (e) {
            toast({ title: 'Invalid position to switch turn', status: 'error' });
        }
    };

    return (
        <Box minH="100vh" p={6}>
            <Container maxW="1000px">
                <Flex justify="space-between" align="center" mb={6}>
                    <HStack>
                        <Button variant="ghost" onClick={() => navigate('/admin')}>
                            ← Back to Dashboard
                        </Button>
                        <Heading size="lg" ml={4} color="whiteAlpha.900">
                            Puzzle Creator
                        </Heading>
                    </HStack>
                    <HStack spacing={2}>
                        <Button size="sm" variant="outline" onClick={toggleTurn} isDisabled={mode !== 'setup'}>
                            Flip Turn
                        </Button>
                        <Button size="sm" variant="outline" colorScheme="orange" onClick={clearBoard} isDisabled={mode !== 'setup'}>
                            Clear Board
                        </Button>
                        <Button size="sm" variant="outline" colorScheme="red" onClick={resetBoard}>
                            Reset Start
                        </Button>
                    </HStack>
                </Flex>

                <Flex direction={{ base: 'column', md: 'row' }} gap={8}>
                    {/* Chess Board Area */}
                    <Box flex="1">
                        <Box
                            w="100%"
                            maxW="500px"
                            mx="auto"
                            mb={4}
                            bg="gray.800"
                            borderRadius="lg"
                            p={2}
                        >
                            <Chessboard
                                key={fen}
                                position={fen}
                                onPieceDrop={onDrop}
                                boardOrientation="white"
                                customDarkSquareStyle={{ backgroundColor: '#00BCD4' }}
                                customLightSquareStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                                arePiecesDraggable={true}
                                snapToCursor={true}
                            />
                        </Box>
                        <Text color="whiteAlpha.600" fontSize="sm" textAlign="center">
                            {mode === 'setup'
                                ? "Setup Mode: Drag pieces to move. Drag off board to remove. Drag from palette to add."
                                : "Solution Mode: Make the ONE correct winning move."}
                        </Text>

                        {/* Spare Pieces Palette - Disabled in v4 (SparePiece component not available) */}
                        {/* {mode === 'setup' && (
                            <Card variant="glass" mt={4}>
                                <CardBody p={3}>
                                    <Text fontSize="sm" color="whiteAlpha.700" mb={2} textAlign="center">
                                        Drag pieces to add them to the board
                                    </Text>
                                    <VStack spacing={2}>
                                        <HStack spacing={1} justify="center">
                                            <Box w="40px" h="40px"><SparePiece pieceType="wK" /></Box>
                                            <Box w="40px" h="40px"><SparePiece pieceType="wQ" /></Box>
                                            <Box w="40px" h="40px"><SparePiece pieceType="wR" /></Box>
                                            <Box w="40px" h="40px"><SparePiece pieceType="wB" /></Box>
                                            <Box w="40px" h="40px"><SparePiece pieceType="wN" /></Box>
                                            <Box w="40px" h="40px"><SparePiece pieceType="wP" /></Box>
                                        </HStack>
                                        <HStack spacing={1} justify="center">
                                            <Box w="40px" h="40px"><SparePiece pieceType="bK" /></Box>
                                            <Box w="40px" h="40px"><SparePiece pieceType="bQ" /></Box>
                                            <Box w="40px" h="40px"><SparePiece pieceType="bR" /></Box>
                                            <Box w="40px" h="40px"><SparePiece pieceType="bB" /></Box>
                                            <Box w="40px" h="40px"><SparePiece pieceType="bN" /></Box>
                                            <Box w="40px" h="40px"><SparePiece pieceType="bP" /></Box>
                                        </HStack>
                                    </VStack>
                                </CardBody>
                            </Card>
                        )} */}

                    </Box>

                    {/* Controls Area */}
                    <Box w={{ base: 'full', md: '400px' }}>
                        <Card variant="glass">
                            <CardBody>
                                <VStack spacing={6} align="stretch">
                                    <Box>
                                        <Text fontWeight="bold" mb={2} color={mode === 'setup' ? 'cyan.300' : 'gray.500'}>
                                            Step 1: Setup Position
                                        </Text>
                                        <FormControl>
                                            <FormLabel fontSize="sm" color="whiteAlpha.700">FEN String</FormLabel>
                                            <Input
                                                value={fen}
                                                onChange={handleFenChange}
                                                size="sm"
                                                fontFamily="monospace"
                                                isDisabled={mode === 'solve'}
                                            />
                                        </FormControl>
                                    </Box>

                                    <Box>
                                        <Button
                                            w="full"
                                            colorScheme={mode === 'setup' ? 'cyan' : 'gray'}
                                            variant={mode === 'setup' ? 'solid' : 'outline'}
                                            onClick={toggleMode}
                                        >
                                            {mode === 'setup' ? 'Proceed to Record Solution' : 'Back to Setup'}
                                        </Button>
                                    </Box>

                                    {mode === 'solve' && (
                                        <Box>
                                            <Text fontWeight="bold" mb={2} color="green.300">
                                                Step 2: Record Solution
                                            </Text>
                                            {solution ? (
                                                <Alert status="success" borderRadius="md" mb={4}>
                                                    <AlertIcon />
                                                    Recorded: <strong>{solution}</strong>
                                                </Alert>
                                            ) : (
                                                <Alert status="info" borderRadius="md" mb={4} variant="subtle" bg="whiteAlpha.100">
                                                    <AlertIcon color="cyan.300" />
                                                    Play the winning move on the board.
                                                </Alert>
                                            )}

                                            <FormControl mt={4} isRequired>
                                                <FormLabel color="whiteAlpha.800">Instruction</FormLabel>
                                                <Input
                                                    placeholder="e.g. Find the mate in 1"
                                                    value={instruction}
                                                    onChange={(e) => setInstruction(e.target.value)}
                                                />
                                            </FormControl>

                                            <FormControl mt={4} isRequired>
                                                <FormLabel color="whiteAlpha.800">Explanation</FormLabel>
                                                <Textarea
                                                    placeholder="e.g. The rook delivers a back-rank checkmate because..."
                                                    value={explanation}
                                                    onChange={(e) => setExplanation(e.target.value)}
                                                />
                                            </FormControl>

                                            <FormControl mt={4}>
                                                <FormLabel color="whiteAlpha.800">Hint (Optional)</FormLabel>
                                                <Textarea
                                                    placeholder="e.g. Look for a check"
                                                    value={hint}
                                                    onChange={(e) => setHint(e.target.value)}
                                                />
                                            </FormControl>

                                            <Button
                                                mt={6}
                                                w="full"
                                                colorScheme="green"
                                                size="lg"
                                                isDisabled={!solution || !instruction || !explanation}
                                                isLoading={saving}
                                                onClick={savePuzzle}
                                            >
                                                Save Puzzle
                                            </Button>
                                        </Box>
                                    )}
                                </VStack>
                            </CardBody>
                        </Card>
                    </Box>
                </Flex>
            </Container>
        </Box >
    );
};

export default PuzzleCreator;
