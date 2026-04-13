import React, { useState, useEffect } from 'react';
import {
    Box,
    Button,
    Container,
    Flex,
    Heading,
    Text,
    SimpleGrid,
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
    Select,
    useToast,
    VStack,
    Badge,
    HStack,
    IconButton
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { puzzlesAPI, adminAPI, authAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

interface PuzzleBank {
    id: number;
    name: string;
    description: string;
    difficulty: 'easy' | 'medium' | 'hard';
    time_limit_seconds: number;
    totalPuzzles: number;
}

const AdminDashboard: React.FC = () => {
    const [banks, setBanks] = useState<PuzzleBank[]>([]);
    const { isOpen, onOpen, onClose } = useDisclosure();
    const { isOpen: isDeleteOpen, onOpen: onDeleteOpen, onClose: onDeleteClose } = useDisclosure();
    const { isOpen: isSettingsOpen, onOpen: onSettingsOpen, onClose: onSettingsClose } = useDisclosure();
    const navigate = useNavigate();
    const toast = useToast();
    const { logout, user } = useAuth();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    // Form state
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [difficulty, setDifficulty] = useState('easy');
    const [timeLimit, setTimeLimit] = useState(0);
    const [creating, setCreating] = useState(false);

    // Delete state
    const [bankToDelete, setBankToDelete] = useState<PuzzleBank | null>(null);
    const [deleting, setDeleting] = useState(false);

    // Settings state
    const [settingsUsername, setSettingsUsername] = useState('');
    const [settingsCurrentPassword, setSettingsCurrentPassword] = useState('');
    const [settingsNewPassword, setSettingsNewPassword] = useState('');
    const [settingsConfirmPassword, setSettingsConfirmPassword] = useState('');
    const [savingSettings, setSavingSettings] = useState(false);

    useEffect(() => {
        loadBanks();
    }, []);

    const loadBanks = async () => {
        try {
            const response = await puzzlesAPI.getBanks();
            if (response.data?.success) {
                setBanks(response.data.banks);
            }
        } catch (error) {
            console.error('Failed to load banks:', error);
        }
    };

    const handleCreateBank = async () => {
        if (!name || !description) return;
        setCreating(true);
        try {
            const response = await adminAPI.createBank(name, description, difficulty, timeLimit);
            if (response.data?.success) {
                toast({ title: 'Bank created successfully', status: 'success' });
                loadBanks();
                onClose();
                setName('');
                setDescription('');
                setTimeLimit(0);
            }
        } catch (error) {
            toast({ title: 'Failed to create bank', status: 'error' });
        } finally {
            setCreating(false);
        }
    };

    const confirmDeleteBank = (bank: PuzzleBank) => {
        setBankToDelete(bank);
        onDeleteOpen();
    };

    const handleDeleteBank = async () => {
        if (!bankToDelete) return;
        setDeleting(true);
        try {
            const response = await adminAPI.deleteBank(bankToDelete.id);
            if (response.data?.success) {
                toast({ title: 'Bank deleted successfully', status: 'success' });
                loadBanks();
                onDeleteClose();
                setBankToDelete(null);
            }
        } catch (error) {
            toast({ title: 'Failed to delete bank', status: 'error' });
        } finally {
            setDeleting(false);
        }
    };

    const openSettings = () => {
        setSettingsUsername(user?.username || '');
        setSettingsCurrentPassword('');
        setSettingsNewPassword('');
        setSettingsConfirmPassword('');
        onSettingsOpen();
    };

    const handleSaveSettings = async () => {
        // Validate passwords match if changing password
        if (settingsNewPassword && settingsNewPassword !== settingsConfirmPassword) {
            toast({ title: 'New passwords do not match', status: 'error' });
            return;
        }

        // Build update data
        const updateData: { username?: string; password?: string; current_password?: string } = {};
        if (settingsUsername !== user?.username) {
            updateData.username = settingsUsername;
        }
        if (settingsNewPassword) {
            if (!settingsCurrentPassword) {
                toast({ title: 'Current password is required', status: 'error' });
                return;
            }
            updateData.password = settingsNewPassword;
            updateData.current_password = settingsCurrentPassword;
        }

        if (Object.keys(updateData).length === 0) {
            toast({ title: 'No changes to save', status: 'info' });
            return;
        }

        setSavingSettings(true);
        try {
            const response = await authAPI.updateProfile(updateData);
            if (response.data?.success) {
                toast({ title: 'Settings updated successfully', status: 'success' });
                onSettingsClose();
            } else {
                toast({ title: response.data?.error || 'Failed to update settings', status: 'error' });
            }
        } catch (error: any) {
            toast({ title: error.response?.data?.error || 'Failed to update settings', status: 'error' });
        } finally {
            setSavingSettings(false);
        }
    };

    return (
        <Box minH="100vh" p={6}>
            <Container maxW="1200px">
                <Flex justify="space-between" align="center" mb={8}>
                    <VStack align="start" spacing={1}>
                        <Heading size="lg" bgGradient="linear(to-r, brand.300, brand.500)" bgClip="text">
                            Admin Dashboard
                        </Heading>
                        <Text color="whiteAlpha.700">Manage puzzle banks and content</Text>
                    </VStack>
                    <HStack spacing={3}>
                        <Button variant="outline" colorScheme="cyan" onClick={() => navigate('/admin/students')} leftIcon={<Text>👥</Text>}>
                            View Students
                        </Button>
                        <Button colorScheme="cyan" onClick={onOpen} leftIcon={<Text>➕</Text>}>
                            Create New Bank
                        </Button>
                        <Button variant="outline" colorScheme="gray" onClick={openSettings} leftIcon={<Text>⚙️</Text>}>
                            Settings
                        </Button>
                        <Button colorScheme="red" variant="outline" onClick={handleLogout} leftIcon={<Text>🚪</Text>}>
                            Logout
                        </Button>
                    </HStack>
                </Flex>

                <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6}>
                    {banks.map((bank) => (
                        <Card
                            key={bank.id}
                            variant="glass"
                            transition="all 0.2s"
                            _hover={{ borderColor: 'brand.500', cursor: 'pointer' }}
                            onClick={() => navigate(`/admin/bank/${bank.id}`)}
                        >
                            <CardBody>
                                <Flex justify="space-between" align="start" mb={4}>
                                    <Heading size="md" color="whiteAlpha.900">{bank.name}</Heading>
                                    <HStack spacing={2}>
                                        <Badge colorScheme={
                                            bank.difficulty === 'easy' ? 'green' :
                                                bank.difficulty === 'medium' ? 'orange' : 'red'
                                        }>
                                            {bank.difficulty}
                                        </Badge>
                                        <IconButton
                                            aria-label="Delete bank"
                                            icon={<Text>🗑️</Text>}
                                            size="xs"
                                            variant="ghost"
                                            colorScheme="red"
                                            onClick={(e) => { e.stopPropagation(); confirmDeleteBank(bank); }}
                                        />
                                    </HStack>
                                </Flex>
                                <Text color="whiteAlpha.700" fontSize="sm" mb={4} noOfLines={2}>
                                    {bank.description}
                                </Text>
                                <Flex justify="space-between" align="center">
                                    <Text fontSize="sm" color="whiteAlpha.600">
                                        {bank.totalPuzzles} puzzles
                                        {bank.time_limit_seconds > 0 && (
                                            <Badge ml={2} colorScheme="purple" variant="subtle">
                                                ⏱️ {bank.time_limit_seconds}s
                                            </Badge>
                                        )}
                                    </Text>
                                    <HStack spacing={2}>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            colorScheme="cyan"
                                            onClick={(e) => { e.stopPropagation(); navigate(`/admin/bank/${bank.id}`); }}
                                        >
                                            View
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            colorScheme="cyan"
                                            onClick={(e) => { e.stopPropagation(); navigate(`/admin/bank/${bank.id}/add-puzzle`); }}
                                        >
                                            Add
                                        </Button>
                                    </HStack>
                                </Flex>
                            </CardBody>
                        </Card>
                    ))}
                </SimpleGrid>

                {/* Create Bank Modal */}
                <Modal isOpen={isOpen} onClose={onClose}>
                    <ModalOverlay backdropFilter="blur(5px)" />
                    <ModalContent bg="gray.900" border="1px solid" borderColor="whiteAlpha.200">
                        <ModalHeader color="white">Create New Puzzle Bank</ModalHeader>
                        <ModalCloseButton color="white" />
                        <ModalBody>
                            <VStack spacing={4}>
                                <FormControl isRequired>
                                    <FormLabel color="whiteAlpha.800">Bank Name</FormLabel>
                                    <Input
                                        placeholder="e.g. 'Rook Endgames'"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        color="white"
                                    />
                                </FormControl>
                                <FormControl isRequired>
                                    <FormLabel color="whiteAlpha.800">Description</FormLabel>
                                    <Input
                                        placeholder="Brief description of the puzzles"
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        color="white"
                                    />
                                </FormControl>
                                <FormControl>
                                    <FormLabel color="whiteAlpha.800">Difficulty</FormLabel>
                                    <Select
                                        value={difficulty}
                                        onChange={(e) => setDifficulty(e.target.value)}
                                        color="white"
                                        bg="gray.800"
                                    >
                                        <option value="easy">Easy</option>
                                        <option value="medium">Medium</option>
                                        <option value="hard">Hard</option>
                                    </Select>
                                </FormControl>
                                <FormControl>
                                    <FormLabel color="whiteAlpha.800">Time Limit (seconds)</FormLabel>
                                    <Input
                                        type="number"
                                        placeholder="0 for no limit"
                                        value={timeLimit}
                                        onChange={(e) => setTimeLimit(parseInt(e.target.value) || 0)}
                                        color="white"
                                    />
                                    <Text fontSize="xs" color="whiteAlpha.600" mt={1}>
                                        Set to 0 for unlimited time.
                                    </Text>
                                </FormControl>
                            </VStack>
                        </ModalBody>
                        <ModalFooter>
                            <Button variant="ghost" mr={3} onClick={onClose} color="whiteAlpha.700">
                                Cancel
                            </Button>
                            <Button
                                colorScheme="cyan"
                                onClick={handleCreateBank}
                                isLoading={creating}
                            >
                                Create Bank
                            </Button>
                        </ModalFooter>
                    </ModalContent>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal isOpen={isDeleteOpen} onClose={onDeleteClose}>
                    <ModalOverlay backdropFilter="blur(5px)" />
                    <ModalContent bg="gray.900" border="1px solid" borderColor="whiteAlpha.200">
                        <ModalHeader color="white">Delete Puzzle Bank</ModalHeader>
                        <ModalCloseButton color="white" />
                        <ModalBody>
                            <Text color="whiteAlpha.800">
                                Are you sure you want to delete <strong>"{bankToDelete?.name}"</strong>?
                            </Text>
                            <Text color="red.300" fontSize="sm" mt={2}>
                                This will permanently delete the bank and all {bankToDelete?.totalPuzzles} puzzles in it.
                            </Text>
                        </ModalBody>
                        <ModalFooter>
                            <Button variant="ghost" mr={3} onClick={onDeleteClose} color="whiteAlpha.700">
                                Cancel
                            </Button>
                            <Button
                                colorScheme="red"
                                onClick={handleDeleteBank}
                                isLoading={deleting}
                            >
                                Delete Bank
                            </Button>
                        </ModalFooter>
                    </ModalContent>
                </Modal>

                {/* Settings Modal */}
                <Modal isOpen={isSettingsOpen} onClose={onSettingsClose}>
                    <ModalOverlay backdropFilter="blur(5px)" />
                    <ModalContent bg="gray.900" border="1px solid" borderColor="whiteAlpha.200">
                        <ModalHeader color="white">Admin Settings</ModalHeader>
                        <ModalCloseButton color="white" />
                        <ModalBody>
                            <VStack spacing={4}>
                                <FormControl>
                                    <FormLabel color="whiteAlpha.800">Username</FormLabel>
                                    <Input
                                        value={settingsUsername}
                                        onChange={(e) => setSettingsUsername(e.target.value)}
                                        placeholder="Enter username"
                                        color="white"
                                    />
                                </FormControl>
                                <Box w="100%" pt={4} borderTop="1px solid" borderColor="whiteAlpha.200">
                                    <Text color="whiteAlpha.600" fontSize="sm" mb={3}>Change Password (optional)</Text>
                                </Box>
                                <FormControl>
                                    <FormLabel color="whiteAlpha.800">Current Password</FormLabel>
                                    <Input
                                        type="password"
                                        value={settingsCurrentPassword}
                                        onChange={(e) => setSettingsCurrentPassword(e.target.value)}
                                        placeholder="Enter current password"
                                        color="white"
                                    />
                                </FormControl>
                                <FormControl>
                                    <FormLabel color="whiteAlpha.800">New Password</FormLabel>
                                    <Input
                                        type="password"
                                        value={settingsNewPassword}
                                        onChange={(e) => setSettingsNewPassword(e.target.value)}
                                        placeholder="Enter new password"
                                        color="white"
                                    />
                                </FormControl>
                                <FormControl>
                                    <FormLabel color="whiteAlpha.800">Confirm New Password</FormLabel>
                                    <Input
                                        type="password"
                                        value={settingsConfirmPassword}
                                        onChange={(e) => setSettingsConfirmPassword(e.target.value)}
                                        placeholder="Confirm new password"
                                        color="white"
                                    />
                                </FormControl>
                            </VStack>
                        </ModalBody>
                        <ModalFooter>
                            <Button variant="ghost" mr={3} onClick={onSettingsClose} color="whiteAlpha.700">
                                Cancel
                            </Button>
                            <Button
                                colorScheme="cyan"
                                onClick={handleSaveSettings}
                                isLoading={savingSettings}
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

export default AdminDashboard;

