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

const Login: React.FC = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();
    const toast = useToast();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!username || !password) {
            toast({ title: 'Please fill in all fields', status: 'warning' });
            return;
        }
        setLoading(true);
        try {
            await login(username, password);
            toast({ title: 'Welcome back!', status: 'success' });
            navigate('/');
        } catch (err: any) {
            toast({
                title: 'Login failed',
                description: err.message || 'Invalid credentials',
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
                variant="glass"
                p={8}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
            >
                <VStack spacing={6}>
                    <Text fontSize="64px" filter="drop-shadow(0 0 10px rgba(0,255,255,0.5))">♞</Text>
                    <Heading size="lg" bgGradient="linear(to-r, brand.300, brand.500)" bgClip="text">
                        Chess Practice
                    </Heading>
                    <Text color="whiteAlpha.700">Sign in to continue</Text>

                    <form onSubmit={handleSubmit} style={{ width: '100%' }}>
                        <VStack spacing={4}>
                            <FormControl>
                                <FormLabel color="whiteAlpha.800">Username</FormLabel>
                                <Input
                                    placeholder="Enter username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    _placeholder={{ color: 'whiteAlpha.400' }}
                                />
                            </FormControl>

                            <FormControl>
                                <FormLabel color="whiteAlpha.800">Password</FormLabel>
                                <Input
                                    type="password"
                                    placeholder="Enter password"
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
                                Sign In
                            </Button>
                        </VStack>
                    </form>

                    <Text color="whiteAlpha.700">
                        Don't have an account?{' '}
                        <Link as={RouterLink} to="/register" color="brand.300" fontWeight="bold">Sign up</Link>
                    </Text>
                </VStack>
            </MotionCard>
        </Box>
    );
};

export default Login;
