import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
    Box,
    VStack,
    Heading,
    Text,
    Input,
    Button,
    FormControl,
    FormLabel,
    useToast,
    Link,
    Card
} from '@chakra-ui/react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const MotionCard = motion(Card);

const Register: React.FC = () => {
    const [name, setName] = useState('');
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();
    const toast = useToast();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !username || !password) {
            toast({ title: 'Please fill in required fields', status: 'warning' });
            return;
        }
        if (password.length < 6) {
            toast({ title: 'Password must be at least 6 characters', status: 'warning' });
            return;
        }
        setLoading(true);
        try {
            await register(name, username, password, email || undefined);
            toast({ title: 'Account created!', status: 'success' });
            navigate('/');
        } catch (err: any) {
            toast({
                title: 'Registration failed',
                description: err.message,
                status: 'error'
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box
            minH="100vh"
            display="flex"
            alignItems="center"
            justifyContent="center"
            p={4}
        >
            <MotionCard
                maxW="400px"
                w="full"
                p={8}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
            >
                <VStack spacing={6}>
                    <Text fontSize="64px" filter="drop-shadow(0 0 10px rgba(0,255,255,0.5))">♞</Text>
                    <Heading size="lg" bgGradient="linear(to-r, brand.300, brand.500)" bgClip="text">
                        Join Chess Practice
                    </Heading>
                    <Text color="whiteAlpha.700">Create your account</Text>

                    <form onSubmit={handleSubmit} style={{ width: '100%' }}>
                        <VStack spacing={4}>
                            <FormControl isRequired>
                                <FormLabel color="whiteAlpha.800">Name</FormLabel>
                                <Input
                                    placeholder="Your full name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    _placeholder={{ color: 'whiteAlpha.400' }}
                                />
                            </FormControl>

                            <FormControl isRequired>
                                <FormLabel color="whiteAlpha.800">Username</FormLabel>
                                <Input
                                    placeholder="Choose a username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    _placeholder={{ color: 'whiteAlpha.400' }}
                                />
                            </FormControl>

                            <FormControl>
                                <FormLabel color="whiteAlpha.800">Email (optional)</FormLabel>
                                <Input
                                    type="email"
                                    placeholder="your@email.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    _placeholder={{ color: 'whiteAlpha.400' }}
                                />
                            </FormControl>

                            <FormControl isRequired>
                                <FormLabel color="whiteAlpha.800">Password</FormLabel>
                                <Input
                                    type="password"
                                    placeholder="Min 6 characters"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    _placeholder={{ color: 'whiteAlpha.400' }}
                                />
                            </FormControl>

                            <Button
                                type="submit"
                                variant="solid"
                                w="full"
                                size="lg"
                                isLoading={loading}
                            >
                                Create Account
                            </Button>
                        </VStack>
                    </form>

                    <Text color="whiteAlpha.700">
                        Already have an account?{' '}
                        <Link as={RouterLink} to="/login" color="brand.300" fontWeight="bold">Sign in</Link>
                    </Text>
                </VStack>
            </MotionCard>
        </Box>
    );
};

export default Register;
