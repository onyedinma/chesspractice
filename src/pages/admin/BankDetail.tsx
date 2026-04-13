import React, { useState, useEffect } from 'react';
import {
    Box,
    Button,
    Container,
    Flex,
    Heading,
    Text,
    Card,
    CardBody,
    useDisclosure,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalFooter,
    ModalBody,
    ModalCloseButton,
    FormControl,
    FormLabel,
    Input,
    Textarea,
    useToast,
    VStack,
    HStack,
    IconButton,
    Badge,
    Spinner,
    Table,
    Thead,
    Tbody,
    Tr,
    Th,
    Td,
    TableContainer
} from '@chakra-ui/react';
import { useParams, useNavigate } from 'react-router-dom';
import { Chess, Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { adminAPI, puzzlesAPI } from '../../services/api';

interface Puzzle {
    id: number;
    bank_id: number;
    fen: string;
    solution: string;
    hint: string | null;
    instruction: string | null;
    explanation: string | null;
    created_at: string;
}

interface Bank {
    id: number;
    name: string;
    description: string;
    difficulty: string;
}

const BankDetail: React.FC = () => {
    const { bankId } = useParams<{ bankId: string }>();
    const navigate = useNavigate();
    const toast = useToast();

    const [bank, setBank] = useState<Bank | null>(null);
    const [puzzles, setPuzzles] = useState<Puzzle[]>([]);
    const [loading, setLoading] = useState(true);

    // Edit modal state
    const { isOpen: isEditOpen, onOpen: onEditOpen, onClose: onEditClose } = useDisclosure();
    const [editingPuzzle, setEditingPuzzle] = useState<Puzzle | null>(null);
    const [editForm, setEditForm] = useState({
        fen: '',
        solution: '',
        hint: '',
        instruction: '',
        explanation: ''
    });
    const [saving, setSaving] = useState(false);

    // Delete modal state
    const { isOpen: isDeleteOpen, onOpen: onDeleteOpen, onClose: onDeleteClose } = useDisclosure();
    const [deletingPuzzle, setDeletingPuzzle] = useState<Puzzle | null>(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bankId]);

    const loadData = async () => {
        if (!bankId) return;
        setLoading(true);
        try {
            // Load bank info
            const banksResponse = await puzzlesAPI.getBanks();
            if (banksResponse.data?.success) {
                const foundBank = banksResponse.data.banks.find((b: Bank) => b.id === parseInt(bankId));
                setBank(foundBank || null);
            }

            // Load puzzles
            const puzzlesResponse = await adminAPI.getPuzzles(parseInt(bankId));
            if (puzzlesResponse.data?.success) {
                setPuzzles(puzzlesResponse.data.puzzles);
            }
        } catch (error) {
            console.error('Failed to load data:', error);
            toast({ title: 'Failed to load puzzles', status: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const openEditModal = (puzzle: Puzzle) => {
        setEditingPuzzle(puzzle);
        setEditForm({
            fen: puzzle.fen,
            solution: puzzle.solution,
            hint: puzzle.hint || '',
            instruction: puzzle.instruction || '',
            explanation: puzzle.explanation || ''
        });
        onEditOpen();
    };

    // Handle piece drops on the edit board
    // react-chessboard v4: onPieceDrop(sourceSquare, targetSquare, piece) where piece is a string like 'wP', 'bQ'
    const onEditBoardDrop = (sourceSquare: string, targetSquare: string, piece: string) => {
        const pieceType = piece;

        try {
            const gameCopy = new Chess(editForm.fen);

            // Regular move
            gameCopy.remove(sourceSquare as Square);
            gameCopy.remove(targetSquare as Square);
            const color = pieceType[0] === 'w' ? 'w' : 'b';
            let type = pieceType[1].toLowerCase() as any;
            if (type === 'p' && (targetSquare[1] === '1' || targetSquare[1] === '8')) {
                type = 'q';
            }
            gameCopy.put({ type, color }, targetSquare as Square);
            setEditForm({ ...editForm, fen: gameCopy.fen() });
            return true;
        } catch (error) {
            console.error('Edit board drop error:', error);
            return false;
        }
    };

    const handleSaveEdit = async () => {
        if (!editingPuzzle) return;
        setSaving(true);
        try {
            const response = await adminAPI.updatePuzzle(editingPuzzle.id, editForm);
            if (response.data?.success) {
                toast({ title: 'Puzzle updated', status: 'success' });
                loadData();
                onEditClose();
            }
        } catch (error) {
            toast({ title: 'Failed to update puzzle', status: 'error' });
        } finally {
            setSaving(false);
        }
    };

    const openDeleteModal = (puzzle: Puzzle) => {
        setDeletingPuzzle(puzzle);
        onDeleteOpen();
    };

    const handleDeletePuzzle = async () => {
        if (!deletingPuzzle) return;
        setDeleting(true);
        try {
            const response = await adminAPI.deletePuzzle(deletingPuzzle.id);
            if (response.data?.success) {
                toast({ title: 'Puzzle deleted', status: 'success' });
                loadData();
                onDeleteClose();
            }
        } catch (error) {
            toast({ title: 'Failed to delete puzzle', status: 'error' });
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <Box minH="100vh" p={6} display="flex" alignItems="center" justifyContent="center">
                <Spinner size="xl" color="cyan.400" />
            </Box>
        );
    }

    return (
        <Box minH="100vh" p={6}>
            <Container maxW="1400px">
                <Flex justify="space-between" align="center" mb={6}>
                    <HStack spacing={4}>
                        <Button variant="ghost" onClick={() => navigate('/admin')}>
                            ← Back
                        </Button>
                        <VStack align="start" spacing={0}>
                            <Heading size="lg" color="whiteAlpha.900">
                                {bank?.name || 'Puzzle Bank'}
                            </Heading>
                            <Text color="whiteAlpha.600" fontSize="sm">
                                {bank?.description}
                            </Text>
                        </VStack>
                        {bank && (
                            <Badge colorScheme={
                                bank.difficulty === 'easy' ? 'green' :
                                    bank.difficulty === 'medium' ? 'orange' : 'red'
                            }>
                                {bank.difficulty}
                            </Badge>
                        )}
                    </HStack>
                    <Button
                        colorScheme="cyan"
                        onClick={() => navigate(`/admin/bank/${bankId}/add-puzzle`)}
                    >
                        ➕ Add Puzzle
                    </Button>
                </Flex>

                {puzzles.length === 0 ? (
                    <Card variant="glass">
                        <CardBody textAlign="center" py={12}>
                            <Text color="whiteAlpha.600" fontSize="lg">
                                No puzzles in this bank yet.
                            </Text>
                            <Button
                                mt={4}
                                colorScheme="cyan"
                                onClick={() => navigate(`/admin/bank/${bankId}/add-puzzle`)}
                            >
                                Create First Puzzle
                            </Button>
                        </CardBody>
                    </Card>
                ) : (
                    <Card variant="glass">
                        <TableContainer>
                            <Table variant="simple">
                                <Thead>
                                    <Tr>
                                        <Th color="whiteAlpha.600">#</Th>
                                        <Th color="whiteAlpha.600">FEN</Th>
                                        <Th color="whiteAlpha.600">Solution</Th>
                                        <Th color="whiteAlpha.600">Instruction</Th>
                                        <Th color="whiteAlpha.600">Actions</Th>
                                    </Tr>
                                </Thead>
                                <Tbody>
                                    {puzzles.map((puzzle, index) => (
                                        <Tr key={puzzle.id} _hover={{ bg: 'whiteAlpha.50' }}>
                                            <Td color="whiteAlpha.700">{index + 1}</Td>
                                            <Td>
                                                <Text
                                                    color="whiteAlpha.800"
                                                    fontSize="xs"
                                                    fontFamily="monospace"
                                                    maxW="200px"
                                                    isTruncated
                                                    title={puzzle.fen}
                                                >
                                                    {puzzle.fen}
                                                </Text>
                                            </Td>
                                            <Td>
                                                <Badge colorScheme="cyan">{puzzle.solution}</Badge>
                                            </Td>
                                            <Td>
                                                <Text
                                                    color="whiteAlpha.700"
                                                    fontSize="sm"
                                                    maxW="200px"
                                                    isTruncated
                                                >
                                                    {puzzle.instruction || '—'}
                                                </Text>
                                            </Td>
                                            <Td>
                                                <HStack spacing={2}>
                                                    <IconButton
                                                        aria-label="Edit puzzle"
                                                        icon={<Text>✏️</Text>}
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => openEditModal(puzzle)}
                                                    />
                                                    <IconButton
                                                        aria-label="Delete puzzle"
                                                        icon={<Text>🗑️</Text>}
                                                        size="sm"
                                                        variant="ghost"
                                                        colorScheme="red"
                                                        onClick={() => openDeleteModal(puzzle)}
                                                    />
                                                </HStack>
                                            </Td>
                                        </Tr>
                                    ))}
                                </Tbody>
                            </Table>
                        </TableContainer>
                    </Card>
                )}

                <Text color="whiteAlpha.500" fontSize="sm" mt={4} textAlign="center">
                    {puzzles.length} puzzle{puzzles.length !== 1 ? 's' : ''} in this bank
                </Text>

                {/* Edit Modal */}
                <Modal isOpen={isEditOpen} onClose={onEditClose} size="4xl">
                    <ModalOverlay backdropFilter="blur(5px)" />
                    <ModalContent bg="gray.900" border="1px solid" borderColor="whiteAlpha.200" maxW="900px">
                        <ModalHeader color="white">Edit Puzzle</ModalHeader>
                        <ModalCloseButton color="white" />
                        <ModalBody>
                            <Flex direction={{ base: 'column', md: 'row' }} gap={6}>
                                {/* Chessboard Editor */}
                                <Box flex="1">
                                    <Box w="100%" maxW="350px" mx="auto">
                                        <Chessboard
                                            key={editForm.fen}
                                            position={editForm.fen}
                                            onPieceDrop={onEditBoardDrop}
                                            boardOrientation="white"
                                            customDarkSquareStyle={{ backgroundColor: '#00BCD4' }}
                                            customLightSquareStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                                            arePiecesDraggable={true}
                                            snapToCursor={true}
                                        />
                                    </Box>
                                    <Text color="whiteAlpha.600" fontSize="xs" textAlign="center" mt={2}>
                                        Drag pieces to move. Drag off to remove.
                                    </Text>
                                    {/* Spare Pieces - Disabled in v4 */}
                                    {/* <HStack spacing={1} justify="center" mt={2}>
                                        <Box w="30px" h="30px"><SparePiece pieceType="wK" /></Box>
                                        <Box w="30px" h="30px"><SparePiece pieceType="wQ" /></Box>
                                        <Box w="30px" h="30px"><SparePiece pieceType="wR" /></Box>
                                        <Box w="30px" h="30px"><SparePiece pieceType="wB" /></Box>
                                        <Box w="30px" h="30px"><SparePiece pieceType="wN" /></Box>
                                        <Box w="30px" h="30px"><SparePiece pieceType="wP" /></Box>
                                    </HStack>
                                    <HStack spacing={1} justify="center" mt={1}>
                                        <Box w="30px" h="30px"><SparePiece pieceType="bK" /></Box>
                                        <Box w="30px" h="30px"><SparePiece pieceType="bQ" /></Box>
                                        <Box w="30px" h="30px"><SparePiece pieceType="bR" /></Box>
                                        <Box w="30px" h="30px"><SparePiece pieceType="bB" /></Box>
                                        <Box w="30px" h="30px"><SparePiece pieceType="bN" /></Box>
                                        <Box w="30px" h="30px"><SparePiece pieceType="bP" /></Box>
                                    </HStack> */}
                                </Box>

                                {/* Form Fields */}
                                <VStack spacing={4} flex="1">
                                    <FormControl>
                                        <FormLabel color="whiteAlpha.800">Solution</FormLabel>
                                        <Input
                                            value={editForm.solution}
                                            onChange={(e) => setEditForm({ ...editForm, solution: e.target.value })}
                                            color="white"
                                        />
                                    </FormControl>
                                    <FormControl>
                                        <FormLabel color="whiteAlpha.800">Instruction</FormLabel>
                                        <Input
                                            value={editForm.instruction}
                                            onChange={(e) => setEditForm({ ...editForm, instruction: e.target.value })}
                                            placeholder="e.g. Find the checkmate"
                                            color="white"
                                        />
                                    </FormControl>
                                    <FormControl>
                                        <FormLabel color="whiteAlpha.800">Explanation</FormLabel>
                                        <Textarea
                                            value={editForm.explanation}
                                            onChange={(e) => setEditForm({ ...editForm, explanation: e.target.value })}
                                            placeholder="Explain why this is the correct move"
                                            color="white"
                                            rows={3}
                                        />
                                    </FormControl>
                                    <FormControl>
                                        <FormLabel color="whiteAlpha.800">Hint</FormLabel>
                                        <Input
                                            value={editForm.hint}
                                            onChange={(e) => setEditForm({ ...editForm, hint: e.target.value })}
                                            placeholder="Optional hint for students"
                                            color="white"
                                        />
                                    </FormControl>
                                    <FormControl>
                                        <FormLabel color="whiteAlpha.800" fontSize="xs">FEN (auto-updated)</FormLabel>
                                        <Input
                                            value={editForm.fen}
                                            onChange={(e) => setEditForm({ ...editForm, fen: e.target.value })}
                                            fontFamily="monospace"
                                            fontSize="xs"
                                            color="whiteAlpha.600"
                                            size="sm"
                                        />
                                    </FormControl>
                                </VStack>
                            </Flex>
                        </ModalBody>
                        <ModalFooter>
                            <Button variant="ghost" mr={3} onClick={onEditClose} color="whiteAlpha.700">
                                Cancel
                            </Button>
                            <Button colorScheme="cyan" onClick={handleSaveEdit} isLoading={saving}>
                                Save Changes
                            </Button>
                        </ModalFooter>
                    </ModalContent>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal isOpen={isDeleteOpen} onClose={onDeleteClose}>
                    <ModalOverlay backdropFilter="blur(5px)" />
                    <ModalContent bg="gray.900" border="1px solid" borderColor="whiteAlpha.200">
                        <ModalHeader color="white">Delete Puzzle</ModalHeader>
                        <ModalCloseButton color="white" />
                        <ModalBody>
                            <Text color="whiteAlpha.800">
                                Are you sure you want to delete this puzzle?
                            </Text>
                            <Text color="red.300" fontSize="sm" mt={2}>
                                This action cannot be undone.
                            </Text>
                        </ModalBody>
                        <ModalFooter>
                            <Button variant="ghost" mr={3} onClick={onDeleteClose} color="whiteAlpha.700">
                                Cancel
                            </Button>
                            <Button colorScheme="red" onClick={handleDeletePuzzle} isLoading={deleting}>
                                Delete
                            </Button>
                        </ModalFooter>
                    </ModalContent>
                </Modal>
            </Container>
        </Box>
    );
};

export default BankDetail;
