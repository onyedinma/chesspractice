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
    ModalFooter,
    Table,
    Thead,
    Tbody,
    Tr,
    Th,
    Td,
    TableContainer,
    Progress,
    Container,
    FormControl,
    FormLabel,
    Input
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { Chessboard } from 'react-chessboard';
import { adminAPI } from '../../services/api';

interface Student {
    id: number;
    name: string;
    username: string;
    email: string | null;
    createdAt: string;
    totalAttempted: number;
    totalCorrect: number;
    accuracy: number;
    banksStarted: number;
}

interface StudentProgress {
    bankId: number;
    bankName: string;
    totalAttempted: number;
    totalCorrect: number;
    currentIndex: number;
    totalPuzzles: number;
    accuracy: number;
}

interface StudentAttempt {
    attemptId: number;
    puzzleId: number;
    fen: string;
    correctMove: string;
    studentMove: string;
    instruction: string | null;
    isCorrect: boolean;
    bankName: string;
    attemptedAt: string;
}

const StudentRecords: React.FC = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const { isOpen, onOpen, onClose } = useDisclosure();
    const { isOpen: isEditOpen, onOpen: onEditOpen, onClose: onEditClose } = useDisclosure();

    const [students, setStudents] = useState<Student[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedStudent, setSelectedStudent] = useState<{ id: number; name: string } | null>(null);
    const [studentProgress, setStudentProgress] = useState<StudentProgress[]>([]);
    const [studentAttempts, setStudentAttempts] = useState<StudentAttempt[]>([]);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [expandedAttempt, setExpandedAttempt] = useState<StudentAttempt | null>(null);

    // Edit student state
    const [editingStudent, setEditingStudent] = useState<Student | null>(null);
    const [editUsername, setEditUsername] = useState('');
    const [editPassword, setEditPassword] = useState('');
    const [editConfirmPassword, setEditConfirmPassword] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadStudents();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const loadStudents = async () => {
        try {
            const response = await adminAPI.getStudents();
            if (response.data?.success) {
                setStudents(response.data.students);
            }
        } catch (error) {
            console.error('Failed to load students:', error);
            toast({ title: 'Failed to load students', status: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const openStudentDetails = async (student: Student) => {
        setSelectedStudent({ id: student.id, name: student.name });
        setLoadingDetails(true);
        onOpen();

        try {
            const response = await adminAPI.getStudentHistory(student.id);
            if (response.data?.success) {
                setStudentProgress(response.data.progress);
                setStudentAttempts(response.data.attempts);
            }
        } catch (error) {
            console.error('Failed to load student details:', error);
            toast({ title: 'Failed to load student details', status: 'error' });
        } finally {
            setLoadingDetails(false);
        }
    };

    const openEditModal = (student: Student) => {
        setEditingStudent(student);
        setEditUsername(student.username);
        setEditPassword('');
        setEditConfirmPassword('');
        onEditOpen();
    };

    const handleSaveStudent = async () => {
        if (!editingStudent) return;

        // Validate passwords match if changing password
        if (editPassword && editPassword !== editConfirmPassword) {
            toast({ title: 'Passwords do not match', status: 'error' });
            return;
        }

        // Build update data
        const updateData: { username?: string; password?: string } = {};
        if (editUsername !== editingStudent.username) {
            updateData.username = editUsername;
        }
        if (editPassword) {
            updateData.password = editPassword;
        }

        if (Object.keys(updateData).length === 0) {
            toast({ title: 'No changes to save', status: 'info' });
            return;
        }

        setSaving(true);
        try {
            const response = await adminAPI.updateStudent(editingStudent.id, updateData);
            if (response.data?.success) {
                toast({ title: 'Student updated successfully', status: 'success' });
                loadStudents(); // Refresh the list
                onEditClose();
            } else {
                toast({ title: response.data?.error || 'Failed to update student', status: 'error' });
            }
        } catch (error: any) {
            toast({ title: error.response?.data?.error || 'Failed to update student', status: 'error' });
        } finally {
            setSaving(false);
        }
    };

    // formatDate function removed - was unused

    if (loading) {
        return (
            <Flex minH="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.500" />
            </Flex>
        );
    }

    return (
        <Box minH="100vh" p={6}>
            <Container maxW="1400px">
                {/* Header */}
                <Flex justify="space-between" align="center" mb={6}>
                    <HStack spacing={4}>
                        <Button variant="ghost" onClick={() => navigate('/admin')}>
                            ← Back
                        </Button>
                        <Heading size="lg" color="whiteAlpha.900">
                            Student Records
                        </Heading>
                    </HStack>
                    <Badge colorScheme="cyan" fontSize="md" px={3} py={1}>
                        {students.length} students
                    </Badge>
                </Flex>

                {students.length === 0 ? (
                    <Card variant="glass" textAlign="center">
                        <CardBody py={12}>
                            <Text fontSize="48px" mb={4}>👥</Text>
                            <Heading size="md" color="whiteAlpha.800" mb={2}>No students yet</Heading>
                            <Text color="whiteAlpha.600">Students will appear here when they register.</Text>
                        </CardBody>
                    </Card>
                ) : (
                    <Card variant="glass">
                        <TableContainer>
                            <Table variant="simple">
                                <Thead>
                                    <Tr>
                                        <Th color="whiteAlpha.600">Student</Th>
                                        <Th color="whiteAlpha.600">Username</Th>
                                        <Th color="whiteAlpha.600" isNumeric>Puzzles Attempted</Th>
                                        <Th color="whiteAlpha.600" isNumeric>Correct</Th>
                                        <Th color="whiteAlpha.600" isNumeric>Accuracy</Th>
                                        <Th color="whiteAlpha.600" isNumeric>Banks</Th>
                                        <Th color="whiteAlpha.600">Actions</Th>
                                    </Tr>
                                </Thead>
                                <Tbody>
                                    {students.map((student) => (
                                        <Tr key={student.id} _hover={{ bg: 'whiteAlpha.50' }}>
                                            <Td>
                                                <Text color="whiteAlpha.900" fontWeight="bold">{student.name}</Text>
                                                <Text color="whiteAlpha.500" fontSize="xs">{student.email || 'No email'}</Text>
                                            </Td>
                                            <Td color="whiteAlpha.700">{student.username}</Td>
                                            <Td isNumeric color="whiteAlpha.700">{student.totalAttempted}</Td>
                                            <Td isNumeric color="green.300">{student.totalCorrect}</Td>
                                            <Td isNumeric>
                                                <Badge colorScheme={student.accuracy >= 70 ? 'green' : student.accuracy >= 50 ? 'yellow' : 'red'}>
                                                    {student.accuracy}%
                                                </Badge>
                                            </Td>
                                            <Td isNumeric color="whiteAlpha.700">{student.banksStarted}</Td>
                                            <Td>
                                                <HStack spacing={1}>
                                                    <Button size="sm" colorScheme="cyan" variant="ghost" onClick={() => openStudentDetails(student)}>
                                                        View
                                                    </Button>
                                                    <Button size="sm" colorScheme="yellow" variant="ghost" onClick={() => openEditModal(student)}>
                                                        Edit
                                                    </Button>
                                                </HStack>
                                            </Td>
                                        </Tr>
                                    ))}
                                </Tbody>
                            </Table>
                        </TableContainer>
                    </Card>
                )}

                {/* Student Detail Modal */}
                <Modal isOpen={isOpen} onClose={onClose} size="4xl">
                    <ModalOverlay backdropFilter="blur(5px)" />
                    <ModalContent bg="gray.900" border="1px solid" borderColor="whiteAlpha.200" maxW="1000px">
                        <ModalHeader color="white">
                            {selectedStudent?.name}'s Progress
                        </ModalHeader>
                        <ModalCloseButton color="white" />
                        <ModalBody pb={6}>
                            {loadingDetails ? (
                                <Flex justify="center" py={8}>
                                    <Spinner size="lg" color="cyan.400" />
                                </Flex>
                            ) : (
                                <VStack spacing={6} align="stretch">
                                    {/* Progress by Bank */}
                                    {studentProgress.length > 0 && (
                                        <Box>
                                            <Heading size="sm" color="whiteAlpha.800" mb={3}>Progress by Bank</Heading>
                                            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                                                {studentProgress.map((prog) => (
                                                    <Card key={prog.bankId} variant="glass" size="sm">
                                                        <CardBody p={3}>
                                                            <Text color="whiteAlpha.900" fontWeight="bold" mb={2}>{prog.bankName}</Text>
                                                            <Flex justify="space-between" mb={1}>
                                                                <Text fontSize="xs" color="whiteAlpha.600">
                                                                    {prog.currentIndex}/{prog.totalPuzzles} completed
                                                                </Text>
                                                                <Badge colorScheme={prog.accuracy >= 70 ? 'green' : 'orange'}>
                                                                    {prog.accuracy}% accuracy
                                                                </Badge>
                                                            </Flex>
                                                            <Progress
                                                                value={(prog.currentIndex / prog.totalPuzzles) * 100}
                                                                size="sm"
                                                                colorScheme="cyan"
                                                                borderRadius="full"
                                                            />
                                                        </CardBody>
                                                    </Card>
                                                ))}
                                            </SimpleGrid>
                                        </Box>
                                    )}

                                    {/* Recent Attempts */}
                                    {studentAttempts.length > 0 && (
                                        <Box>
                                            <Heading size="sm" color="whiteAlpha.800" mb={3}>Recent Attempts</Heading>

                                            {/* Expanded Attempt View */}
                                            {expandedAttempt && (
                                                <Card variant="glass" mb={4} border="2px solid" borderColor="cyan.500">
                                                    <CardBody p={4}>
                                                        <Flex justify="space-between" align="start" mb={3}>
                                                            <Badge colorScheme={expandedAttempt.isCorrect ? 'green' : 'red'} fontSize="md" px={3} py={1}>
                                                                {expandedAttempt.isCorrect ? '✓ Correct' : '✗ Incorrect'}
                                                            </Badge>
                                                            <Button size="xs" variant="ghost" onClick={() => setExpandedAttempt(null)}>
                                                                ✕ Close
                                                            </Button>
                                                        </Flex>
                                                        <Flex gap={6} direction={{ base: 'column', md: 'row' }}>
                                                            <Box w={{ base: '100%', md: '250px' }} flexShrink={0}>
                                                                <Chessboard
                                                                    position={expandedAttempt.fen}
                                                                    customDarkSquareStyle={{ backgroundColor: '#00BCD4' }}
                                                                    customLightSquareStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                                                                />
                                                            </Box>
                                                            <VStack align="start" spacing={3} flex="1">
                                                                <Box>
                                                                    <Text fontSize="xs" color="whiteAlpha.500">Bank</Text>
                                                                    <Text color="whiteAlpha.900" fontWeight="bold">{expandedAttempt.bankName}</Text>
                                                                </Box>
                                                                {expandedAttempt.instruction && (
                                                                    <Box bg="blue.600" p={2} borderRadius="md" w="100%">
                                                                        <Text color="white" fontSize="sm">{expandedAttempt.instruction}</Text>
                                                                    </Box>
                                                                )}
                                                                <SimpleGrid columns={2} spacing={4} w="100%">
                                                                    <Box>
                                                                        <Text fontSize="xs" color="whiteAlpha.500">Student's Move</Text>
                                                                        <Badge colorScheme={expandedAttempt.isCorrect ? 'green' : 'red'} fontSize="lg">
                                                                            {expandedAttempt.studentMove}
                                                                        </Badge>
                                                                    </Box>
                                                                    <Box>
                                                                        <Text fontSize="xs" color="whiteAlpha.500">Correct Move</Text>
                                                                        <Badge colorScheme="green" fontSize="lg">
                                                                            {expandedAttempt.correctMove}
                                                                        </Badge>
                                                                    </Box>
                                                                </SimpleGrid>
                                                                <Text fontSize="xs" color="whiteAlpha.500">
                                                                    Attempted: {new Date(expandedAttempt.attemptedAt).toLocaleString()}
                                                                </Text>
                                                            </VStack>
                                                        </Flex>
                                                    </CardBody>
                                                </Card>
                                            )}

                                            <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={3}>
                                                {studentAttempts.slice(0, 12).map((attempt) => (
                                                    <Card
                                                        key={attempt.attemptId}
                                                        variant="glass"
                                                        size="sm"
                                                        cursor="pointer"
                                                        _hover={{ borderColor: 'cyan.500' }}
                                                        border={expandedAttempt?.attemptId === attempt.attemptId ? '2px solid' : '1px solid'}
                                                        borderColor={expandedAttempt?.attemptId === attempt.attemptId ? 'cyan.500' : 'transparent'}
                                                        onClick={() => setExpandedAttempt(attempt)}
                                                    >
                                                        <CardBody p={2}>
                                                            <Flex gap={2}>
                                                                <Box w="60px" h="60px" flexShrink={0}>
                                                                    <Chessboard
                                                                        position={attempt.fen}
                                                                        customDarkSquareStyle={{ backgroundColor: '#00BCD4' }}
                                                                        customLightSquareStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                                                                    />
                                                                </Box>
                                                                <VStack align="start" spacing={0} flex="1">
                                                                    <Badge colorScheme={attempt.isCorrect ? 'green' : 'red'} size="sm">
                                                                        {attempt.isCorrect ? '✓' : '✗'}
                                                                    </Badge>
                                                                    <Text fontSize="xs" color="whiteAlpha.600">{attempt.bankName}</Text>
                                                                    <Text fontSize="xs" color="whiteAlpha.700">
                                                                        {attempt.studentMove} {!attempt.isCorrect && `→ ${attempt.correctMove}`}
                                                                    </Text>
                                                                </VStack>
                                                            </Flex>
                                                        </CardBody>
                                                    </Card>
                                                ))}
                                            </SimpleGrid>
                                        </Box>
                                    )}

                                    {studentProgress.length === 0 && studentAttempts.length === 0 && (
                                        <Text color="whiteAlpha.600" textAlign="center" py={8}>
                                            This student hasn't attempted any puzzles yet.
                                        </Text>
                                    )}
                                </VStack>
                            )}
                        </ModalBody>
                    </ModalContent>
                </Modal>

                {/* Edit Student Modal */}
                <Modal isOpen={isEditOpen} onClose={onEditClose}>
                    <ModalOverlay backdropFilter="blur(5px)" />
                    <ModalContent bg="gray.900" border="1px solid" borderColor="whiteAlpha.200">
                        <ModalHeader color="white">
                            Edit Student: {editingStudent?.name}
                        </ModalHeader>
                        <ModalCloseButton color="white" />
                        <ModalBody>
                            <VStack spacing={4}>
                                <FormControl>
                                    <FormLabel color="whiteAlpha.800">Username</FormLabel>
                                    <Input
                                        value={editUsername}
                                        onChange={(e) => setEditUsername(e.target.value)}
                                        placeholder="Enter username"
                                        color="white"
                                    />
                                </FormControl>
                                <FormControl>
                                    <FormLabel color="whiteAlpha.800">New Password</FormLabel>
                                    <Input
                                        type="password"
                                        value={editPassword}
                                        onChange={(e) => setEditPassword(e.target.value)}
                                        placeholder="Leave blank to keep current"
                                        color="white"
                                    />
                                </FormControl>
                                <FormControl>
                                    <FormLabel color="whiteAlpha.800">Confirm Password</FormLabel>
                                    <Input
                                        type="password"
                                        value={editConfirmPassword}
                                        onChange={(e) => setEditConfirmPassword(e.target.value)}
                                        placeholder="Confirm new password"
                                        color="white"
                                    />
                                </FormControl>
                            </VStack>
                        </ModalBody>
                        <ModalFooter>
                            <Button variant="ghost" mr={3} onClick={onEditClose} color="whiteAlpha.700">
                                Cancel
                            </Button>
                            <Button
                                colorScheme="cyan"
                                onClick={handleSaveStudent}
                                isLoading={saving}
                            >
                                Save Changes
                            </Button>
                        </ModalFooter>
                    </ModalContent>
                </Modal>
            </Container>
        </Box>
    );
};

export default StudentRecords;
